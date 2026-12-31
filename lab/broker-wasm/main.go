//go:build js && wasm

// Browser bridge for the broker's storage engine. It replaces the TCP layer:
// each operation makes the same store calls as internal/server/handler.go.
package main

import (
	"syscall/js"

	"brokerwasm/store"
)

const (
	dir          = "data/log"
	base         = "messages"
	segmentBytes = 160
	maxMessage   = 64
)

var st *store.Store

func fail(err string) any { return map[string]any{"error": err} }

func open() any {
	s, err := store.New(dir, base)
	if err != nil {
		return fail(err.Error())
	}
	s.SetMaxBytes(segmentBytes)
	st = s
	return map[string]any{"segmentBytes": segmentBytes, "maxMessage": maxMessage}
}

// Group ids become file names, so only the two demo groups are accepted.
func validGroup(g string) bool { return g == "billing" || g == "emails" }

func call(_ js.Value, args []js.Value) any {
	op := args[0].String()
	if op == "open" {
		return open()
	}
	if st == nil {
		return fail("broker is not open")
	}
	switch op {
	case "close":
		if err := st.Close(); err != nil {
			return fail(err.Error())
		}
		st = nil
		return map[string]any{}
	case "produce":
		data := []byte(args[1].String())
		if len(data) == 0 || len(data) > maxMessage {
			return fail("message must be 1-64 bytes")
		}
		id, err := st.Append(data)
		if err != nil {
			return fail(err.Error())
		}
		return map[string]any{"offset": int(id)}
	case "fetch":
		g := args[1].String()
		if !validGroup(g) {
			return fail("unknown group")
		}
		next, err := st.GetNextOffset(g)
		if err != nil {
			return fail(err.Error())
		}
		data, err := st.ReadByID(next)
		if err != nil {
			return map[string]any{"offset": int(next), "empty": true}
		}
		return map[string]any{"offset": int(next), "message": string(data)}
	case "commit":
		g := args[1].String()
		if !validGroup(g) {
			return fail("unknown group")
		}
		if err := st.CommitOffset(g, uint64(args[2].Int())); err != nil {
			return fail(err.Error())
		}
		return map[string]any{}
	case "read":
		data, err := st.ReadByID(uint64(args[1].Int()))
		if err != nil {
			return fail(err.Error())
		}
		return map[string]any{"message": string(data)}
	}
	return fail("unknown operation")
}

func main() {
	js.Global().Set("brokerCall", js.FuncOf(call))
	select {}
}
