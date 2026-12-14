import fs from "node:fs"
import path from "node:path"

const exts = [".COM", ".EXE", ".BAT", ".CMD"]

const lookup = (env: NodeJS.ProcessEnv, name: string) =>
  Object.entries(env).find(([key]) => key.toUpperCase() === name)?.at(1)

const split = (value: string | undefined) =>
  (value ?? "")
    .split(";")
    .map((entry) => entry.trim().replace(/^"|"$/g, ""))
    .filter(Boolean)

export function resolve(command: string, env: NodeJS.ProcessEnv = process.env, platform = process.platform) {
  if (platform !== "win32") return command
  if (path.extname(command) || command.includes("/") || command.includes("\\")) return command
  const suffixes = split(lookup(env, "PATHEXT") || exts.join(";"))
  for (const dir of split(lookup(env, "PATH"))) {
    for (const ext of suffixes) {
      const file = path.join(dir, command + ext)
      if (fs.existsSync(file)) return file
    }
  }
  return command
}
