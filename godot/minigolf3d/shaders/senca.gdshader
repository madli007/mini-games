shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, shadows_disabled;
void fragment() {
	float d = length(UV - 0.5) * 2.0;
	ALBEDO = vec3(0.01, 0.03, 0.02);
	ALPHA = 0.55 * pow(clamp(1.0 - d, 0.0, 1.0), 1.4);
}
