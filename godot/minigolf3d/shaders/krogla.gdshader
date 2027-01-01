shader_type spatial;
// Krogla: jamice in bel pas v prostoru krogle, da se vrtenje vidi.
uniform vec3 barva : source_color = vec3(1.0, 0.3, 0.2);
varying vec3 o;
void vertex() { o = normalize(VERTEX); }
void fragment() {
	// Jamice: mreža po krogli (dve projekciji), samo v normali in rahlo v barvi
	vec2 q = vec2(atan(o.x, o.z) * 3.2, o.y * 5.0);
	q.x *= 0.5 + 0.5 * sqrt(max(0.0, 1.0 - o.y * o.y)) ;
	q.x += mod(floor(q.y), 2.0) * 0.5;
	vec2 c = fract(q) - 0.5;
	float j = smoothstep(0.38, 0.2, length(c)) * smoothstep(0.96, 0.8, abs(o.y));
	float pas = smoothstep(0.24, 0.2, abs(o.x + 0.04));
	float pika = smoothstep(0.34, 0.3, length(o.yz)) * step(0.0, abs(o.x) - 0.5);
	vec3 b = mix(barva, vec3(0.96), max(pas, pika));
	ALBEDO = b * (1.0 - 0.13 * j);
	ROUGHNESS = 0.24;
	SPECULAR = 0.55;
	RIM = 0.25;
	RIM_TINT = 0.5;
}
