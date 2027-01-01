shader_type spatial;
// Trata okoli steze. COLOR.r = senčenje ob stezi, g = dno ribnika.
uniform vec3 barva : source_color = vec3(0.22, 0.42, 0.10);
uniform vec3 barva2 : source_color = vec3(0.36, 0.52, 0.14);
uniform sampler2D trata : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D sum : filter_linear_mipmap, repeat_enable;
uniform vec3 luknja = vec3(0.0, 0.0, 0.3);   // trata ne sme gledati skozi jamico
varying vec3 wp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	if (distance(wp.xz, luknja.xy) < luknja.z) { discard; }
	float a = texture(trata, wp.xz * 0.42).r;
	float b = texture(trata, wp.zx * 0.13 + 0.3).r;
	vec3 n = texture(sum, wp.xz * 0.035).rgb;
	vec3 n2 = texture(sum, wp.xz * 0.16).rgb;
	float bliz = clamp(1.0 - length(VERTEX) / 45.0, 0.0, 1.0);
	float t = mix(0.62, a * 0.65 + b * 0.35, 0.35 + 0.65 * bliz);
	vec3 c = mix(barva, barva2, clamp(n.r * 0.75 + n2.g * 0.5 - 0.2, 0.0, 1.0)) * (0.45 + 0.9 * t);
	vec3 zemlja = vec3(0.30, 0.24, 0.15) * (0.6 + 0.6 * n2.r);
	c = mix(c, zemlja, smoothstep(0.25, 0.6, COLOR.g + (n2.g - 0.5) * 0.4));
	ALBEDO = c * mix(0.45, 1.0, COLOR.r);
	ROUGHNESS = 0.95;
	SPECULAR = 0.1;
}
