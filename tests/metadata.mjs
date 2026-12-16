import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
const requirePath = path => existsSync(new URL('../'+path,import.meta.url))
const read = file => readFileSync(new URL('../'+file,import.meta.url),'utf8')
const pkg = JSON.parse(read('package.json'))
assert.equal(pkg.license,'MIT')
assert.ok(read('LICENSE').includes('Copyright (c) 2026 '+pkg.author))
assert.ok(read('desktop/AssemblyInfo.cs').includes('Copyright © 2026 '+pkg.author))
for(const file of ['README.md','THIRD_PARTY_NOTICES.md','CONTRIBUTING.md','SECURITY.md']){
  for(const [,path] of read(file).matchAll(/\]\(([^)]+)\)/g)){
    if(!path.startsWith('#')&&!path.includes('://'))assert.ok(requirePath(path),path)
  }
}
