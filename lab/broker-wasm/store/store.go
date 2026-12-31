package store

import (
	"encoding/binary"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
)

type Segment struct {
	BaseOffset uint64
	LogFile    *os.File
	IdxFile    *os.File
}

type Store struct {
	mu          sync.RWMutex
	dirPath     string
	baseName    string
	segments    []*Segment
	active      *Segment
	nextID      uint64
	maxBytes    int64
	currentSize int64
}

func New(dirPath string, fileName string) (*Store, error) {
	if err := os.MkdirAll(dirPath, 0o755); err != nil {
		return nil, fmt.Errorf("failed to create directory: %w", err)
	}

	s := &Store{
		dirPath:  dirPath,
		baseName: fileName,
		maxBytes: 1024 * 1024,
	}

	if err := s.discoverSegments(); err != nil {
		return nil, err
	}

	return s, nil
}

func (s *Store) discoverSegments() error {
	entries, err := os.ReadDir(s.dirPath)
	if err != nil {
		return fmt.Errorf("failed to read directory: %w", err)
	}

	segmentMap := make(map[uint64]*Segment)

	// Find all segment files and group by base offset
	for _, entry := range entries {
		name := entry.Name()
		if !strings.Contains(name, s.baseName) {
			continue
		}

		// Parse base offset from filename: "messages-0000000001.log" or "messages.log"
		var baseOffset uint64
		if strings.HasPrefix(name, s.baseName+"-") && strings.HasSuffix(name, ".log") {
			offsetStr := strings.TrimPrefix(name, s.baseName+"-")
			offsetStr = strings.TrimSuffix(offsetStr, ".log")
			fmt.Sscanf(offsetStr, "%d", &baseOffset)
		} else if name == s.baseName+".log" {
			baseOffset = 0
		} else {
			continue
		}

		if _, exists := segmentMap[baseOffset]; !exists {
			segmentMap[baseOffset] = &Segment{BaseOffset: baseOffset}
		}
	}

	// Open files in name order
	var offsets []uint64
	for offset := range segmentMap {
		offsets = append(offsets, offset)
	}
	sort.Slice(offsets, func(i, j int) bool { return offsets[i] < offsets[j] })

	// Set when a file was named by the old rotation (after the NEXT offset).
	legacy := false

	// Open files for each segment
	for _, offset := range offsets {
		seg := segmentMap[offset]

		logPath := s.getLogPath(offset)
		idxPath := s.getIdxPath(offset)

		lf, err := os.OpenFile(logPath, os.O_APPEND|os.O_CREATE|os.O_RDWR, 0o644)
		if err != nil {
			return fmt.Errorf("failed to open log file %s: %w", logPath, err)
		}

		ifile, err := os.OpenFile(idxPath, os.O_APPEND|os.O_CREATE|os.O_RDWR, 0o644)
		if err != nil {
			lf.Close()
			return fmt.Errorf("failed to open idx file %s: %w", idxPath, err)
		}

		seg.LogFile = lf
		seg.IdxFile = ifile

		// The index holds each message's real offset. Trust it over the file name,
		// which older versions got wrong on rotation. An empty log means any index
		// bytes are leftovers from a crash, so keep the name's offset then.
		first := make([]byte, 16)
		logInfo, statErr := lf.Stat()
		if _, err := ifile.ReadAt(first, 0); err == nil && statErr == nil && logInfo.Size() > 0 {
			id := binary.BigEndian.Uint64(first[0:8])
			if id < seg.BaseOffset {
				legacy = true
			}
			seg.BaseOffset = id
		}
		s.segments = append(s.segments, seg)
	}

	sort.SliceStable(s.segments, func(i, j int) bool { return s.segments[i].BaseOffset < s.segments[j].BaseOffset })

	// If no segments exist, create initial segment
	if len(s.segments) == 0 {
		seg := &Segment{BaseOffset: 0}
		logPath := s.getLogPath(0)
		idxPath := s.getIdxPath(0)

		lf, err := os.OpenFile(logPath, os.O_APPEND|os.O_CREATE|os.O_RDWR, 0o644)
		if err != nil {
			return err
		}
		ifile, err := os.OpenFile(idxPath, os.O_APPEND|os.O_CREATE|os.O_RDWR, 0o644)
		if err != nil {
			lf.Close()
			return err
		}

		seg.LogFile = lf
		seg.IdxFile = ifile
		s.segments = append(s.segments, seg)
	}

	s.active = s.segments[len(s.segments)-1]

	if legacy {
		if err := s.activateLegacyHead(); err != nil {
			return err
		}
	}

	// Recover nextID and validate WAL
	if err := s.recoverState(); err != nil {
		return err
	}

	return nil
}

// activateLegacyHead handles an old-style directory that stopped right after rotating:
// the unnumbered files are empty or missing, so they sort as offset 0 even though
// they are where writing continues.
func (s *Store) activateLegacyHead() error {
	headPath := s.getLogPath(0)
	if info, err := os.Stat(headPath); err == nil && info.Size() > 0 {
		return nil
	}

	var head *Segment
	var next uint64
	rest := s.segments[:0:0]
	for _, seg := range s.segments {
		if seg.LogFile.Name() == headPath {
			head = seg
			continue
		}
		rest = append(rest, seg)
		last, ok, err := lastID(seg)
		if err != nil {
			return err
		}
		if ok && last+1 > next {
			next = last + 1
		}
	}

	if head == nil {
		lf, err := os.OpenFile(headPath, os.O_APPEND|os.O_CREATE|os.O_RDWR, 0o644)
		if err != nil {
			return err
		}
		ifile, err := os.OpenFile(s.getIdxPath(0), os.O_APPEND|os.O_CREATE|os.O_RDWR, 0o644)
		if err != nil {
			lf.Close()
			return err
		}
		head = &Segment{LogFile: lf, IdxFile: ifile}
	}

	head.BaseOffset = next
	s.segments = append(rest, head)
	s.active = head
	return nil
}

// lastID returns the offset in a segment's last complete index entry.
func lastID(seg *Segment) (uint64, bool, error) {
	info, err := seg.IdxFile.Stat()
	if err != nil {
		return 0, false, fmt.Errorf("failed to stat index: %w", err)
	}
	if info.Size() < 16 {
		return 0, false, nil
	}
	entry := make([]byte, 16)
	if _, err := seg.IdxFile.ReadAt(entry, (info.Size()/16-1)*16); err != nil {
		return 0, false, fmt.Errorf("failed to read index: %w", err)
	}
	return binary.BigEndian.Uint64(entry[0:8]), true, nil
}

func (s *Store) getLogPath(offset uint64) string {
	if offset == 0 {
		return filepath.Join(s.dirPath, s.baseName+".log")
	}
	return filepath.Join(s.dirPath, fmt.Sprintf("%s-%010d.log", s.baseName, offset))
}

func (s *Store) getIdxPath(offset uint64) string {
	if offset == 0 {
		return filepath.Join(s.dirPath, s.baseName+".idx")
	}
	return filepath.Join(s.dirPath, fmt.Sprintf("%s-%010d.idx", s.baseName, offset))
}

func (s *Store) recoverState() error {
	// Drop a half-written record first, so it is not counted below.
	if err := s.validateWAL(); err != nil {
		return err
	}

	// An empty active segment still tells us where offsets continue from.
	nextID := s.active.BaseOffset

	for _, seg := range s.segments {
		last, ok, err := lastID(seg)
		if err != nil {
			return err
		}
		if ok && last+1 > nextID {
			nextID = last + 1
		}
	}

	s.nextID = nextID

	// Calculate current size of active segment
	logInfo, err := s.active.LogFile.Stat()
	if err != nil {
		return fmt.Errorf("failed to stat log: %w", err)
	}
	s.currentSize = logInfo.Size()

	return nil
}

// validateWAL trims the active segment back to its last complete record: a partial
// index entry, index entries whose data never reached the log, and unindexed bytes.
func (s *Store) validateWAL() error {
	idxInfo, err := s.active.IdxFile.Stat()
	if err != nil {
		return fmt.Errorf("failed to stat index: %w", err)
	}
	logInfo, err := s.active.LogFile.Stat()
	if err != nil {
		return fmt.Errorf("failed to stat log: %w", err)
	}

	entries := idxInfo.Size() / 16
	logEnd := int64(0)

	for ; entries > 0; entries-- {
		entry := make([]byte, 16)
		if _, err := s.active.IdxFile.ReadAt(entry, (entries-1)*16); err != nil {
			return fmt.Errorf("failed to read index: %w", err)
		}
		// Offsets only ever increase. A tail of zeros left by a power cut does not.
		if entries > 1 {
			prev := make([]byte, 8)
			if _, err := s.active.IdxFile.ReadAt(prev, (entries-2)*16); err != nil {
				return fmt.Errorf("failed to read index: %w", err)
			}
			if binary.BigEndian.Uint64(entry[0:8]) <= binary.BigEndian.Uint64(prev) {
				continue
			}
		}
		pos := int64(binary.BigEndian.Uint64(entry[8:16]))
		if pos < 0 || pos > logInfo.Size()-4 {
			continue
		}
		lenBuf := make([]byte, 4)
		if _, err := s.active.LogFile.ReadAt(lenBuf, pos); err != nil {
			return fmt.Errorf("failed to read log: %w", err)
		}
		end := pos + 4 + int64(binary.BigEndian.Uint32(lenBuf))
		if end <= logInfo.Size() {
			logEnd = end
			break
		}
	}

	if err := s.active.IdxFile.Truncate(entries * 16); err != nil {
		return fmt.Errorf("failed to truncate index: %w", err)
	}
	if err := s.active.LogFile.Truncate(logEnd); err != nil {
		return fmt.Errorf("failed to truncate log: %w", err)
	}

	return nil
}

// find locates the index entry for an offset by the id stored in it. Directories
// written by older versions can have gaps inside a segment, so position in the file
// cannot be computed from the offset alone.
func (s *Store) find(id uint64) (*Segment, []byte, error) {
	for i := len(s.segments) - 1; i >= 0; i-- {
		seg := s.segments[i]
		if seg.BaseOffset > id {
			continue
		}

		info, err := seg.IdxFile.Stat()
		if err != nil {
			return nil, nil, fmt.Errorf("failed to stat index: %w", err)
		}

		entry := make([]byte, 16)
		var readErr error
		count := int(info.Size() / 16)
		n := sort.Search(count, func(k int) bool {
			if _, err := seg.IdxFile.ReadAt(entry, int64(k)*16); err != nil {
				readErr = err
				return true
			}
			return binary.BigEndian.Uint64(entry[0:8]) >= id
		})
		if readErr != nil {
			return nil, nil, fmt.Errorf("failed to read index: %w", readErr)
		}
		if n == count {
			continue
		}
		if _, err := seg.IdxFile.ReadAt(entry, int64(n)*16); err != nil {
			return nil, nil, fmt.Errorf("failed to read index: %w", err)
		}
		if binary.BigEndian.Uint64(entry[0:8]) == id {
			return seg, entry, nil
		}
	}
	return nil, nil, fmt.Errorf("message id %d not found", id)
}

// rotate starts a new active segment named after the first offset it will hold.
// Earlier segments keep their names and stay open for reads until Close.
func (s *Store) rotate() error {
	logPath := s.getLogPath(s.nextID)
	idxPath := s.getIdxPath(s.nextID)

	lf, err := os.OpenFile(logPath, os.O_APPEND|os.O_CREATE|os.O_EXCL|os.O_RDWR, 0o644)
	if err != nil {
		return err
	}

	ifile, err := os.OpenFile(idxPath, os.O_APPEND|os.O_CREATE|os.O_EXCL|os.O_RDWR, 0o644)
	if err != nil {
		lf.Close()
		os.Remove(logPath)
		return err
	}

	seg := &Segment{BaseOffset: s.nextID, LogFile: lf, IdxFile: ifile}
	s.segments = append(s.segments, seg)
	s.active = seg
	s.currentSize = 0

	return nil
}

func (s *Store) Append(data []byte) (uint64, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	// Rotation Logic: If current log + new data > maxBytes, rotate
	if s.currentSize > 0 && s.currentSize+int64(len(data))+4 > s.maxBytes {
		if err := s.rotate(); err != nil {
			return 0, fmt.Errorf("rotation failed: %w", err)
		}
	}

	pos, _ := s.active.LogFile.Seek(0, io.SeekEnd)

	// Write Log
	lenBuf := make([]byte, 4)
	binary.BigEndian.PutUint32(lenBuf, uint32(len(data)))
	s.active.LogFile.Write(lenBuf)
	s.active.LogFile.Write(data)

	// Write Index
	idxBuf := make([]byte, 16)
	binary.BigEndian.PutUint64(idxBuf[0:8], s.nextID)
	binary.BigEndian.PutUint64(idxBuf[8:16], uint64(pos))
	s.active.IdxFile.Write(idxBuf)

	s.active.LogFile.Sync()
	s.active.IdxFile.Sync()

	id := s.nextID
	s.nextID++
	s.currentSize += int64(len(data)) + 4

	return id, nil
}

func (s *Store) ReadByID(id uint64) ([]byte, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	seg, idxEntry, err := s.find(id)
	if err != nil {
		return nil, err
	}

	logPos := binary.BigEndian.Uint64(idxEntry[8:16])

	// Read from the correct segment's log
	lenBuf := make([]byte, 4)
	if _, err := seg.LogFile.ReadAt(lenBuf, int64(logPos)); err != nil {
		return nil, fmt.Errorf("failed to read message length: %w", err)
	}
	msgLen := binary.BigEndian.Uint32(lenBuf)

	payload := make([]byte, msgLen)
	if _, err := seg.LogFile.ReadAt(payload, int64(logPos)+4); err != nil {
		return nil, fmt.Errorf("failed to read message payload: %w", err)
	}

	return payload, nil
}

func (s *Store) GetOffset(groupID string) uint64 {
	path := filepath.Join(s.dirPath, groupID+".offset")
	data, err := os.ReadFile(path)
	if err != nil {
		return 0
	}
	return binary.BigEndian.Uint64(data)
}

func (s *Store) CommitOffset(groupID string, id uint64) error {
	path := filepath.Join(s.dirPath, groupID+".offset")
	buf := make([]byte, 8)
	binary.BigEndian.PutUint64(buf, id)
	return os.WriteFile(path, buf, 0o644)
}

func (s *Store) GetNextOffset(groupID string) (uint64, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	// Check if group has a committed offset
	path := filepath.Join(s.dirPath, groupID+".offset")
	data, err := os.ReadFile(path)

	var lastOffset uint64
	if err == nil && len(data) == 8 {
		// Group has committed an offset, start from next
		lastOffset = binary.BigEndian.Uint64(data)
		return lastOffset + 1, nil
	}

	// No committed offset yet, start from 0
	return 0, nil
}

func (s *Store) Close() error {
	s.mu.Lock()
	defer s.mu.Unlock()

	for _, seg := range s.segments {
		if seg.LogFile != nil {
			seg.LogFile.Close()
		}
		if seg.IdxFile != nil {
			seg.IdxFile.Close()
		}
	}
	return nil
}
