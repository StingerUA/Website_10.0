"""Small reader of unpacked GLB files (plain.mjs): meshes with their world positions."""
import json, struct, numpy as np
T = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}; N = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def trs(n):
    if 'matrix' in n: return np.array(n['matrix'], float).reshape(4, 4).T
    x, y, z, w = n.get('rotation', [0, 0, 0, 1]); M = np.eye(4); M[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * np.array(n.get('scale', [1, 1, 1])); M[:3, 3] = n.get('translation', [0, 0, 0]); return M
def meshes(f, k=1.):
    """[(path of node names, positions in the world * k, triangles, material name)]"""
    b = open(f, 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + L]); o = 20 + L + 8; out = []
    def acc(i): a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; d = np.dtype(T[a['componentType']]); w = N[a['type']] * d.itemsize; st = v.get('byteStride') or w; s = o + v.get('byteOffset', 0) + a.get('byteOffset', 0); return np.lib.stride_tricks.as_strided(np.frombuffer(b, np.uint8, count=st * (a['count'] - 1) + w, offset=s), (a['count'], w), (st, 1)).copy().view(d)
    def walk(i, M, path):
        n = j['nodes'][i]; W = M @ trs(n); p = path + [n.get('name', '')]
        if 'mesh' in n:
            for q in j['meshes'][n['mesh']]['primitives']: V = acc(q['attributes']['POSITION']) @ W[:3, :3].T + W[:3, 3]; F = acc(q['indices']).reshape(-1, 3).astype(int); out.append((p, V * k, F[:, ::-1] if np.linalg.det(W[:3, :3]) < 0 else F, j['materials'][q['material']].get('name', '')))
        for c in n.get('children', []): walk(c, W, p)
    for r in j['scenes'][0]['nodes']: walk(r, np.eye(4), [])
    return out
