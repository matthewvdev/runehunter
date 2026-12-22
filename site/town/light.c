// Bakes sky light and bounced sun into the town's vertices.
// usage: light tris.f32 pts.f32 out.f32 samples sunx suny sunz
// Triangle record: 9 position floats, 3 albedo, 3 emission. Point record: position, normal, spread.
// Spread is how far a sample may wander along the surface; rays that start inside something are
// ignored. A negative spread (the ground) keeps them, which gives soft contact shadows.
#include <math.h>
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct { float x, y, z; } V;
static inline V v(float x, float y, float z) { V r = {x, y, z}; return r; }
static inline V add(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline V sub(V a, V b) { return v(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline V mul(V a, float k) { return v(a.x * k, a.y * k, a.z * k); }
static inline V had(V a, V b) { return v(a.x * b.x, a.y * b.y, a.z * b.z); }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) { return v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static inline V unit(V a) { float l = sqrtf(dot(a, a)); return l > 0 ? mul(a, 1 / l) : v(0, 1, 0); }
typedef struct { V a, e1, e2, n; int src; } Tri;
typedef struct { V lo, hi; int left, count; } Node; // count > 0: leaf at left
static float *T; static Tri *tr; static Node *nodes; static int nn, nt; static V sun; static float *P, *O; static long np; static int S;
static const V SUNC = {2.05f, 1.72f, 1.22f};
static int cmpAxis; static float cen(int i, int ax) { float *t = T + 15L * i; return t[ax] + t[3 + ax] + t[6 + ax]; }
static int *ord;
static void bounds(int s, int e, V *lo, V *hi) { *lo = v(1e9, 1e9, 1e9); *hi = v(-1e9, -1e9, -1e9); for (int i = s; i < e; i++) { float *t = T + 15L * ord[i]; for (int k = 0; k < 9; k += 3) { lo->x = fminf(lo->x, t[k]); lo->y = fminf(lo->y, t[k + 1]); lo->z = fminf(lo->z, t[k + 2]); hi->x = fmaxf(hi->x, t[k]); hi->y = fmaxf(hi->y, t[k + 1]); hi->z = fmaxf(hi->z, t[k + 2]); } } }
static float area(V lo, V hi) { V d = sub(hi, lo); return d.x * d.y + d.y * d.z + d.z * d.x; }
static void build(int id, int s, int e) {
  Node *n = &nodes[id]; bounds(s, e, &n->lo, &n->hi); int c = e - s; n->count = 0; if (c <= 4) { n->left = s; n->count = c; return; }
  float clo[3] = {1e9, 1e9, 1e9}, chi[3] = {-1e9, -1e9, -1e9}; for (int i = s; i < e; i++) for (int k = 0; k < 3; k++) { float q = cen(ord[i], k); clo[k] = fminf(clo[k], q); chi[k] = fmaxf(chi[k], q); }
  float best = 1e30f; int ba = -1, bb = 0; enum { B = 12 };
  for (int ax = 0; ax < 3; ax++) { float ext = chi[ax] - clo[ax]; if (ext < 1e-6f) continue; V lo[B], hi[B]; int ct[B] = {0}; for (int b = 0; b < B; b++) { lo[b] = v(1e9, 1e9, 1e9); hi[b] = v(-1e9, -1e9, -1e9); }
    for (int i = s; i < e; i++) { int b = (int)((cen(ord[i], ax) - clo[ax]) / ext * B); if (b >= B) b = B - 1; ct[b]++; float *t = T + 15L * ord[i]; for (int k = 0; k < 9; k += 3) { lo[b].x = fminf(lo[b].x, t[k]); lo[b].y = fminf(lo[b].y, t[k + 1]); lo[b].z = fminf(lo[b].z, t[k + 2]); hi[b].x = fmaxf(hi[b].x, t[k]); hi[b].y = fmaxf(hi[b].y, t[k + 1]); hi[b].z = fmaxf(hi[b].z, t[k + 2]); } }
    for (int q = 1; q < B; q++) { V l1 = v(1e9, 1e9, 1e9), h1 = v(-1e9, -1e9, -1e9), l2 = l1, h2 = h1; int c1 = 0, c2 = 0; for (int b = 0; b < B; b++) { if (!ct[b]) continue; V *l = b < q ? &l1 : &l2, *h = b < q ? &h1 : &h2; l->x = fminf(l->x, lo[b].x); l->y = fminf(l->y, lo[b].y); l->z = fminf(l->z, lo[b].z); h->x = fmaxf(h->x, hi[b].x); h->y = fmaxf(h->y, hi[b].y); h->z = fmaxf(h->z, hi[b].z); if (b < q) c1 += ct[b]; else c2 += ct[b]; } if (!c1 || !c2) continue; float cost = c1 * area(l1, h1) + c2 * area(l2, h2); if (cost < best) { best = cost; ba = ax; bb = q; } } }
  int m = s; if (ba < 0) m = (s + e) / 2; else { float ext = chi[ba] - clo[ba]; for (int i = s; i < e; i++) { int b = (int)((cen(ord[i], ba) - clo[ba]) / ext * B); if (b >= B) b = B - 1; if (b < bb) { int t = ord[i]; ord[i] = ord[m]; ord[m++] = t; } } }
  if (m == s || m == e) m = (s + e) / 2; // rounding can put everything on one side
  int l = nn; nn += 2; nodes[id].left = l; build(l, s, m); build(l + 1, m, e);
}
static int hit(V o, V d, float tmax, float *th, int any) {
  int st[256], sp = 0, res = -1; V inv = v(1 / (fabsf(d.x) < 1e-9f ? 1e-9f : d.x), 1 / (fabsf(d.y) < 1e-9f ? 1e-9f : d.y), 1 / (fabsf(d.z) < 1e-9f ? 1e-9f : d.z)); st[sp++] = 0;
  while (sp) { Node *n = &nodes[st[--sp]]; float a = (n->lo.x - o.x) * inv.x, b = (n->hi.x - o.x) * inv.x, t0 = fminf(a, b), t1 = fmaxf(a, b); a = (n->lo.y - o.y) * inv.y; b = (n->hi.y - o.y) * inv.y; t0 = fmaxf(t0, fminf(a, b)); t1 = fminf(t1, fmaxf(a, b)); a = (n->lo.z - o.z) * inv.z; b = (n->hi.z - o.z) * inv.z; t0 = fmaxf(t0, fminf(a, b)); t1 = fminf(t1, fmaxf(a, b)); if (t1 < fmaxf(t0, 0) || t0 > tmax) continue;
    if (n->count) { for (int i = n->left; i < n->left + n->count; i++) { Tri *q = &tr[i]; V p = cross(d, q->e2); float det = dot(q->e1, p); if (fabsf(det) < 1e-10f) continue; float id = 1 / det; V s = sub(o, q->a); float u = dot(s, p) * id; if (u < 0 || u > 1) continue; V r = cross(s, q->e1); float w = dot(d, r) * id; if (w < 0 || u + w > 1) continue; float t = dot(q->e2, r) * id; if (t > 1e-4f && t < tmax) { tmax = t; res = i; if (any) return i; } } }
    else { st[sp++] = n->left; st[sp++] = n->left + 1; } }
  *th = tmax; return res;
}
static V sky(V d) { float h = d.y; V zen = v(0.36f, 0.56f, 0.95f), hor = v(0.80f, 0.84f, 0.88f), low = v(0.60f, 0.70f, 0.76f); if (h < 0) { float k = fminf(1, -h * 3); return add(mul(hor, 0.72f * (1 - k)), mul(low, 0.62f * k)); } float k = powf(h, 0.55f); V c = add(mul(hor, 1 - k), mul(zen, k)); float g = fmaxf(0, dot(d, sun)); return add(mul(c, 0.86f), mul(v(1, 0.8f, 0.5f), 0.5f * powf(g, 6))); }
static inline uint32_t rnd(uint32_t *s) { *s ^= *s << 13; *s ^= *s >> 17; *s ^= *s << 5; return *s; }
static inline float rf(uint32_t *s) { return (rnd(s) >> 8) * (1.0f / 16777216.0f); }
static V cosdir(V n, float u, float w) { float r = sqrtf(u), a = 6.2831853f * w; V t = fabsf(n.y) < 0.9f ? unit(cross(n, v(0, 1, 0))) : unit(cross(n, v(1, 0, 0))), b = cross(n, t); return add(add(mul(t, r * cosf(a)), mul(b, r * sinf(a))), mul(n, sqrtf(fmaxf(0, 1 - u)))); }
static V shadeHit(int i, V p, V d, uint32_t *s, int depth) {
  Tri *q = &tr[i]; float *t = T + 15L * q->src; V n = q->n; if (dot(n, d) > 0) n = mul(n, -1); V alb = v(t[9], t[10], t[11]), e = v(t[12], t[13], t[14]), L = v(0, 0, 0); float th, nd = dot(n, sun); V o = add(p, mul(n, 2e-3f));
  if (nd > 0 && hit(o, sun, 400, &th, 1) < 0) L = add(L, mul(SUNC, nd));
  if (depth) { V dd = cosdir(n, rf(s), rf(s)); int j = hit(o, dd, 400, &th, 0); L = add(L, j < 0 ? sky(dd) : shadeHit(j, add(o, mul(dd, th)), dd, s, depth - 1)); } else L = add(L, v(0.2f, 0.23f, 0.25f));
  return add(e, had(alb, L));
}
static void *work(void *arg) {
  long id = (long)arg;
  for (long b = id * 512; b < np; b += 2 * 512) for (long i = b; i < np && i < b + 512; i++) {
    float *q = P + i * 7, wide = q[6]; V p = v(q[0], q[1], q[2]), n = unit(v(q[3], q[4], q[5])), t1 = fabsf(n.y) < 0.9f ? unit(cross(n, v(0, 1, 0))) : unit(cross(n, v(1, 0, 0))), t2 = cross(n, t1), o = add(p, mul(n, 0.035f)), sum = v(0, 0, 0); uint32_t s = 2463534242u ^ (uint32_t)(i * 2654435761u); rnd(&s); rnd(&s); rnd(&s); float r2 = rf(&s); int in = 0;
    for (int k = 0; k < S; k++) { float u = (k + rf(&s)) / S, w = fmodf(r2 + k * 0.61803399f, 1), th; V d = cosdir(n, u, w), f = o; if (wide > 0) { float a = 6.2831853f * rf(&s), r = wide * sqrtf(rf(&s)); f = add(o, add(mul(t1, cosf(a) * r), mul(t2, sinf(a) * r))); }
      int j = hit(f, d, 400, &th, 0); if (j < 0) { sum = add(sum, sky(d)); continue; } if (dot(tr[j].n, d) > 0 && th < 2.5f) { in++; if (wide >= 0) continue; } sum = add(sum, shadeHit(j, add(f, mul(d, th)), d, &s, 1)); }
    int ok = wide < 0 ? S : S - in; if (ok) sum = mul(sum, 1.0f / ok); O[i * 3] = sum.x; O[i * 3 + 1] = sum.y; O[i * 3 + 2] = wide >= 0 && ok < S * 0.3 ? -1 : sum.z; // -1 marks a buried corner
  }
  return 0;
}
// Cull: a corner is buried when most upward rays leave more solids than they enter.
static int winding(V o, V d) {
  int st[256], sp = 0, w = 0; V inv = v(1 / (fabsf(d.x) < 1e-9f ? 1e-9f : d.x), 1 / (fabsf(d.y) < 1e-9f ? 1e-9f : d.y), 1 / (fabsf(d.z) < 1e-9f ? 1e-9f : d.z)); st[sp++] = 0;
  while (sp) { Node *n = &nodes[st[--sp]]; float a = (n->lo.x - o.x) * inv.x, b = (n->hi.x - o.x) * inv.x, t0 = fminf(a, b), t1 = fmaxf(a, b); a = (n->lo.y - o.y) * inv.y; b = (n->hi.y - o.y) * inv.y; t0 = fmaxf(t0, fminf(a, b)); t1 = fminf(t1, fmaxf(a, b)); a = (n->lo.z - o.z) * inv.z; b = (n->hi.z - o.z) * inv.z; t0 = fmaxf(t0, fminf(a, b)); t1 = fminf(t1, fmaxf(a, b)); if (t1 < fmaxf(t0, 0)) continue;
    if (n->count) { for (int i = n->left; i < n->left + n->count; i++) { Tri *q = &tr[i]; V p = cross(d, q->e2); float det = dot(q->e1, p); if (fabsf(det) < 1e-10f) continue; float id = 1 / det; V s = sub(o, q->a); float u = dot(s, p) * id; if (u < 0 || u > 1) continue; V r = cross(s, q->e1); float e = dot(d, r) * id; if (e < 0 || u + e > 1) continue; if (dot(q->e2, r) * id > 1e-5f) w += dot(q->n, d) > 0 ? 1 : -1; } }
    else { st[sp++] = n->left; st[sp++] = n->left + 1; } }
  return w;
}
static unsigned char *K; static long nc;
static void *cullWork(void *arg) {
  long id = (long)arg;
  for (long b = id * 256; b < nc; b += 2 * 256) for (long i = b; i < nc && i < b + 256; i++) {
    float *t = T + 15L * i; V a = v(t[0], t[1], t[2]), q = v(t[3], t[4], t[5]), r = v(t[6], t[7], t[8]), n = unit(cross(sub(q, a), sub(r, a))), c = mul(add(add(a, q), r), 1.0f / 3); uint32_t s = 88172645u ^ (uint32_t)(i * 2654435761u); rnd(&s); rnd(&s); int open = 0;
    for (int k = 0; k < 7 && !open; k++) { V m = k == 0 ? c : k < 4 ? add(mul(c, 0.1f), mul(k == 1 ? a : k == 2 ? q : r, 0.9f)) : add(mul(c, 0.16f), mul(add(k == 4 ? a : k == 5 ? q : r, k == 4 ? q : k == 5 ? r : a), 0.42f)); V o = add(m, mul(n, 0.006f)); int in = 0; for (int j = 0; j < 11; j++) { float y = 0.25f + 0.7f * rf(&s), e = 6.2831853f * rf(&s), h = sqrtf(1 - y * y); in += winding(o, v(cosf(e) * h, y, sinf(e) * h)) > 0; } if (in < 9) open = 1; }
    K[i] = open;
  }
  return 0;
}
static float *rd(const char *f, long *n) { FILE *h = fopen(f, "rb"); fseek(h, 0, SEEK_END); long b = ftell(h); rewind(h); float *p = malloc(b); if (fread(p, 1, b, h) != (size_t)b) exit(2); fclose(h); *n = b / 4; return p; }
int main(int c, char **a) {
  long n; (void)c; (void)cmpAxis; T = rd(a[1], &n); nt = n / 15; P = rd(a[2], &n); np = n / 7; S = atoi(a[4]); sun = unit(v(atof(a[5]), atof(a[6]), atof(a[7])));
  ord = malloc(nt * sizeof(int)); for (int i = 0; i < nt; i++) ord[i] = i; nodes = malloc(sizeof(Node) * 2L * nt); nn = 1; build(0, 0, nt); tr = malloc(sizeof(Tri) * nt);
  for (int i = 0; i < nt; i++) { float *t = T + 15L * ord[i]; V p = v(t[0], t[1], t[2]), q = v(t[3], t[4], t[5]), r = v(t[6], t[7], t[8]); tr[i].a = p; tr[i].e1 = sub(q, p); tr[i].e2 = sub(r, p); tr[i].n = unit(cross(tr[i].e1, tr[i].e2)); tr[i].src = ord[i]; }
  pthread_t th[2];
  if (c > 8) { nc = atol(a[8]); K = malloc(nc); for (long i = 0; i < 2; i++) pthread_create(&th[i], 0, cullWork, (void *)i); for (int i = 0; i < 2; i++) pthread_join(th[i], 0); long keep = 0; for (long i = 0; i < nc; i++) keep += K[i]; printf("visible triangles %ld of %ld\n", keep, nc); FILE *h = fopen(a[3], "wb"); fwrite(K, 1, nc, h); fclose(h); return 0; }
  O = malloc(np * 12); for (long i = 0; i < 2; i++) pthread_create(&th[i], 0, work, (void *)i); for (int i = 0; i < 2; i++) pthread_join(th[i], 0);
  long bad = 0; for (long i = 0; i < np; i++) if (O[i * 3 + 2] < 0) bad++;
  printf("nodes %d, buried points %ld\n", nn, bad); FILE *h = fopen(a[3], "wb"); fwrite(O, 12, np, h); fclose(h); return 0;
}
