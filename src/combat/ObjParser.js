// Minimal reader for the Blender OBJ/MTL files in this project.
export function parseMtl(text) {
  const colors = {}; let name;
  for (const line of text.split('\n')) {
    const [key, ...rest] = line.trim().split(/\s+/);
    if (key === 'newmtl') name = rest[0];
    if (key === 'Kd') colors[name] = rest.map(Number);
  }
  return colors;
}
// Returns { materialName: [x, y, z, ...] } as a flat list of triangles.
export function parseObj(text) {
  const verts = [], groups = {}; let mat = 'default';
  for (const line of text.split('\n')) {
    const [key, ...rest] = line.trim().split(/\s+/);
    if (key === 'v') verts.push(rest.map(Number));
    else if (key === 'usemtl') mat = rest[0];
    else if (key === 'f') {
      const ids = rest.map(t => parseInt(t, 10) - 1), out = (groups[mat] ||= []);
      for (let i = 1; i < ids.length - 1; i++) out.push(...verts[ids[0]], ...verts[ids[i]], ...verts[ids[i + 1]]);
    }
  }
  return groups;
}
