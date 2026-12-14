import { test, expect, describe, afterAll } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { resolve } from "../../src/kilocode/mcp/command"

const root = fs.mkdtempSync(path.join(os.tmpdir(), "kilo-mcp-command-"))
const touch = (name: string) => fs.writeFileSync(path.join(root, name), "")

touch("shim.CMD")
touch("both.EXE")
touch("both.CMD")

afterAll(() => fs.rmSync(root, { recursive: true, force: true }))

const env = (patch: Record<string, string> = {}) => ({ Path: root, PATHEXT: ".EXE;.CMD", ...patch })

describe("resolve", () => {
  test("finds a bare shim on PATH and returns its absolute path", () => {
    expect(resolve("shim", env(), "win32")).toBe(path.join(root, "shim.CMD"))
  })

  test("follows the PATHEXT order when a name has several extensions", () => {
    expect(resolve("both", env({ PATHEXT: ".CMD;.EXE" }), "win32")).toBe(path.join(root, "both.CMD"))
    expect(resolve("both", env({ PATHEXT: ".EXE;.CMD" }), "win32")).toBe(path.join(root, "both.EXE"))
  })

  test("falls back to the default extensions when the child env carries no PATHEXT", () => {
    expect(resolve("shim", { Path: root }, "win32")).toBe(path.join(root, "shim.CMD"))
  })

  test("leaves a name that no PATH directory holds for the transport to report", () => {
    expect(resolve("missing", env(), "win32")).toBe("missing")
    expect(resolve("missing", { PATH: "", PATHEXT: ".CMD" }, "win32")).toBe("missing")
  })

  test("leaves a command that already names a file alone", () => {
    expect(resolve("shim.CMD", env(), "win32")).toBe("shim.CMD")
    expect(resolve("C:\\tools\\server.exe", env(), "win32")).toBe("C:\\tools\\server.exe")
    expect(resolve("./server", env(), "win32")).toBe("./server")
  })

  test("leaves every other platform alone", () => {
    expect(resolve("npx", env(), "darwin")).toBe("npx")
    expect(resolve("npx", env(), "linux")).toBe("npx")
  })

  test("reads a quoted PATH entry", () => {
    expect(resolve("shim", env({ Path: `"${root}"` }), "win32")).toBe(path.join(root, "shim.CMD"))
  })
})
