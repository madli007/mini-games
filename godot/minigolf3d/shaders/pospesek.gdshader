shader_type spatial;
// Pospeševalna proga: tekoče puščice. UV.y teče v smeri gibanja (v metrih), UV.x prečno −1…1.
render_mode blend_mix;
uniform vec3 barva : source_color = vec3(1.0, 0.72, 0.1);
void fragment() {
	float p = fract(UV.y * 1.25 - TIME * 1.6 + abs(UV.x) * 0.55);
	float s = smoothstep(0.0, 0.06, p) * smoothstep(0.5, 0.44, p) * step(abs(UV.x), 0.82);
	float okvir = smoothstep(0.9, 0.93, abs(UV.x));
	ALBEDO = mix(vec3(0.05, 0.09, 0.12), barva, max(s, okvir));
	EMISSION = barva * s * 0.55;
	ALPHA = 0.93;
	ROUGHNESS = 0.4;
}
