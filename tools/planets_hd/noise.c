// gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC noise.c -o noise.so -lm     gradient noise and cells at points of space
#include <math.h>
#include <stdint.h>
static inline uint32_t h3(int x, int y, int z, uint32_t s) { uint32_t h = (uint32_t)x * 0x8da6b343u ^ (uint32_t)y * 0xd8163841u ^ (uint32_t)z * 0xcb1ab31fu ^ s * 0x9e3779b9u; h ^= h >> 13; h *= 0x5bd1e995u; h ^= h >> 15; h *= 0x27d4eb2fu; return h ^ (h >> 14); }
static inline float gr(uint32_t h, float x, float y, float z) { switch (h & 15) { case 0: case 12: return x + y; case 1: case 14: return -x + y; case 2: return x - y; case 3: return -x - y; case 4: return x + z; case 5: return -x + z; case 6: return x - z; case 7: return -x - z; case 8: return y + z; case 9: case 13: return -y + z; case 10: return y - z; default: return -y - z; } }
static inline float fade(float t) { return t * t * t * (t * (t * 6 - 15) + 10); }
static float perlin(float x, float y, float z, uint32_t s) {
  int X = (int)floorf(x), Y = (int)floorf(y), Z = (int)floorf(z); x -= X; y -= Y; z -= Z; float u = fade(x), v = fade(y), w = fade(z), r[2];
  for (int k = 0; k < 2; k++) { float a = gr(h3(X, Y, Z + k, s), x, y, z - k), b = gr(h3(X + 1, Y, Z + k, s), x - 1, y, z - k), c = gr(h3(X, Y + 1, Z + k, s), x, y - 1, z - k), d = gr(h3(X + 1, Y + 1, Z + k, s), x - 1, y - 1, z - k); float p = a + u * (b - a), q = c + u * (d - c); r[k] = p + v * (q - p); }
  return r[0] + w * (r[1] - r[0]); }
// mode 0 = fbm, 1 = ridged, 2 = billow
void fbm(const float *P, long n, float f, int oct, float lac, float gain, uint32_t seed, int mode, float *out) {
#pragma omp parallel for schedule(static, 4096)
  for (long i = 0; i < n; i++) { float a = 1, v = 0, t = 0, q = f; for (int o = 0; o < oct; o++) { float e = perlin(P[3 * i] * q + o * 7.3f, P[3 * i + 1] * q - o * 3.1f, P[3 * i + 2] * q + o * 1.7f, seed + o); if (mode == 1) { e = 1 - fabsf(e) * 1.6f; e *= e; } else if (mode == 2) e = fabsf(e) * 2 - .5f; v += a * e; t += a; a *= gain; q *= lac; } out[i] = v / t; } }
// nearest and second nearest feature point, id of the nearest cell
void cells(const float *P, long n, float f, uint32_t seed, float *f1, float *f2, float *id) {
#pragma omp parallel for schedule(static, 4096)
  for (long i = 0; i < n; i++) { float x = P[3 * i] * f, y = P[3 * i + 1] * f, z = P[3 * i + 2] * f; int X = (int)floorf(x), Y = (int)floorf(y), Z = (int)floorf(z); float a = 9, b = 9; uint32_t w = 0;
    for (int dx = -1; dx < 2; dx++) for (int dy = -1; dy < 2; dy++) for (int dz = -1; dz < 2; dz++) { uint32_t h = h3(X + dx, Y + dy, Z + dz, seed); float px = X + dx + (h & 1023) / 1023.f - x, py = Y + dy + ((h >> 10) & 1023) / 1023.f - y, pz = Z + dz + ((h >> 20) & 1023) / 1023.f - z, d = px * px + py * py + pz * pz; if (d < a) { b = a; a = d; w = h; } else if (d < b) b = d; }
    f1[i] = sqrtf(a); f2[i] = sqrtf(b); id[i] = (w * 2654435761u >> 16 & 65535) / 65535.f; } }
