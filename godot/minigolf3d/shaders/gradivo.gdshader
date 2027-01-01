shader_type spatial;
// Les robov in kamniti podzidki: siva tekstura × barva; UV v metrih, COLOR.r = senčenje.
render_mode cull_disabled;
uniform vec3 barva : source_color = vec3(0.6, 0.4, 0.22);
uniform sampler2D tekstura : filter_linear_mipmap_anisotropic, repeat_enable;
uniform vec2 merilo = vec2(0.5, 1.0);
uniform float hrapavost = 0.7;
uniform float moc = 1.0;
void fragment() {
	float t = mix(1.0, texture(tekstura, UV * merilo).r * 1.35, moc);
	ALBEDO = barva * t * COLOR.r;
	ROUGHNESS = clamp(hrapavost + (1.0 - t) * 0.25, 0.0, 1.0);
	SPECULAR = 0.35;
}
