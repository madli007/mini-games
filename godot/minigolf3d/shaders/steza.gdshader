shader_type spatial;
// Tla steze: filc, pesek, led. COLOR.r = senčenje ob robovih, g = pesek (> 0,5), b = led (> 0,5). Luknja je izrezana.
uniform vec3 barva : source_color = vec3(0.16, 0.5, 0.24);
uniform sampler2D filc : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D sum : filter_linear_mipmap, repeat_enable;
uniform vec3 luknja = vec3(0.0, 0.0, 0.3);
varying vec3 wp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	if (distance(wp.xz, luknja.xy) < luknja.z) { discard; }
	vec3 n1 = texture(sum, wp.xz * 0.07).rgb;
	vec3 n2 = texture(sum, wp.xz * 0.45).rgb;
	float f = texture(filc, wp.xz * 0.9).r;
	// Pasovi košnje v dveh smereh
	float pas = smoothstep(-0.12, 0.12, sin(wp.z * 3.14159 / 1.0)) * 0.5 + smoothstep(-0.12, 0.12, sin(wp.x * 3.14159 / 1.0)) * 0.5;
	vec3 trava = barva * (0.66 + 0.55 * f) * (0.93 + 0.13 * pas) * (0.9 + 0.22 * n1.r);
	vec3 v = normalize(VIEW);
	float fr = pow(1.0 - clamp(dot(normalize(NORMAL), v), 0.0, 1.0), 3.0);
	trava += barva * fr * 0.35;
	float rob = (n2.g - 0.5) * 0.16;
	float pe = smoothstep(0.485, 0.515, COLOR.g + rob);
	float le = smoothstep(0.49, 0.51, COLOR.b + rob * 0.3);
	float val = sin((wp.x + n1.g * 2.2) * 9.0 + n2.r * 3.0) * 0.5 + 0.5;
	vec3 pesek = vec3(0.78, 0.60, 0.34) * (0.80 + 0.14 * val + 0.25 * n2.b);
	pesek *= 0.72 + 0.28 * smoothstep(0.5, 0.62, COLOR.g + rob);
	float raz = smoothstep(0.47, 0.5, n2.r) * (1.0 - smoothstep(0.5, 0.53, n2.r));
	vec3 led = mix(vec3(0.22, 0.46, 0.63), vec3(0.45, 0.68, 0.80), n1.r) + vec3(raz * 0.14) + fr * 0.12;
	ALBEDO = mix(mix(trava, pesek, pe), led, le) * mix(0.42, 1.0, COLOR.r);
	AO = COLOR.r;
	ROUGHNESS = mix(0.92, 0.12 + 0.2 * n2.g, le);
	SPECULAR = mix(0.12, 0.6, le);
}
