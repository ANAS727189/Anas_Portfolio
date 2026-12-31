// Additions for the browser demo. Not part of the upstream repository.
package store

// SetMaxBytes lowers the segment size (1 MiB upstream) so rotation is visible.
func (s *Store) SetMaxBytes(n int64) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.maxBytes = n
}
