shader_type spatial;
// Ribnik: dve premikajoči se plasti valov, pena ob bregu (COLOR.r = globina 0–1), odsev neba iz okolja.
render_mode blend_mix, cull_back;
uniform vec3 plitvo : source_color = vec3(0.24, 0.58, 0.60);
uniform vec3 globoko : source_color = vec3(0.05, 0.25, 0.36);
uniform vec3 nebo : source_color = vec3(0.7, 0.85, 0.95);
uniform sampler2D sum : filter_linear_mipmap, repeat_enable;
varying vec3 wp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
float val(vec2 p) { return texture(sum, p * 0.11 + vec2(TIME * 0.012, TIME * 0.008)).g + texture(sum, p * 0.17 - vec2(TIME * 0.01, -TIME * 0.014)).g; }
void fragment() {
	float e = 0.12;
	float h = val(wp.xz);
	vec3 n = normalize(vec3((h - val(wp.xz + vec2(e, 0.0))) * 0.55, 1.0, (h - val(wp.xz + vec2(0.0, e))) * 0.55));
	NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);
	float fr = 0.03 + 0.9 * pow(1.0 - clamp(dot(NORMAL, normalize(VIEW)), 0.0, 1.0), 5.0);
	float g = smoothstep(0.0, 0.75, COLOR.r);
	float pena = smoothstep(0.1, 0.03, COLOR.r + (h - 1.0) * 0.22 + 0.02 * sin(TIME * 1.3 + wp.x * 2.0));
	float blesk = smoothstep(1.22, 1.34, h);
	ALBEDO = mix(mix(plitvo, globoko, g), nebo, fr * 0.42) + vec3(pena * 0.35 + blesk * 0.10);
	ALPHA = clamp(0.62 + 0.34 * g + fr * 0.3 + pena * 0.3, 0.0, 0.97);
	ROUGHNESS = 0.16;
	SPECULAR = 0.4;
}
