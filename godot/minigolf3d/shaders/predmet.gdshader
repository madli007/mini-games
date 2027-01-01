shader_type spatial;
// Modeli iz Blenderja: barva in vpečeno senčenje v ogliščih, alfa = zibanje v vetru.
// Kar stoji med kamero in kroglo (krošnja, mlin), se rastrsko izreže, da krogla nikoli ne izgine.
render_mode cull_disabled, diffuse_burley;
uniform vec3 odtenek : source_color = vec3(1.0);
uniform float zibanje = 0.0;
uniform float hrapavost = 0.85;
uniform float presevanje = 0.0;
uniform vec3 krogla_poz = vec3(0.0, -1000.0, 0.0);
uniform float vidnost = 1.0;      // mlin zbledi, ko je kamera v njem ali tik za njim
varying vec3 wp;
void vertex() {
	wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	if (zibanje > 0.0) {
		float a = COLOR.a * zibanje;
		float f = TIME * 1.7 + wp.x * 0.7 + wp.z * 0.5;
		vec3 d = vec3(sin(f) + 0.4 * sin(f * 2.7 + wp.y * 3.0), 0.0, cos(f * 0.8 + wp.y)) * a;
		VERTEX += (inverse(mat3(MODEL_MATRIX)) * d);
		wp += d;
	}
}
void fragment() {
	if (!IN_SHADOW_PASS) {
		vec3 cam = INV_VIEW_MATRIX[3].xyz;
		vec3 s = krogla_poz + vec3(0.0, 0.1, 0.0) - cam;
		float t = dot(wp - cam, s) / dot(s, s);
		float d = distance(wp, cam + s * t);
		float k = t > 0.0 && t < 0.94 ? smoothstep(0.55, 1.15, d) : 1.0;
		k = min(k, smoothstep(0.7, 1.6, distance(wp, cam)));
		k = min(k, vidnost);
		float dit = fract(52.9829189 * fract(dot(floor(FRAGCOORD.xy), vec2(0.06711056, 0.00583715))));
		if (k < 0.999 && k < dit + 0.01) { discard; }
	}
	ALBEDO = COLOR.rgb * odtenek;
	ROUGHNESS = hrapavost;
	SPECULAR = 0.25;
	EMISSION = max(COLOR.rgb - vec3(1.0), vec3(0.0)) * 1.4 + ALBEDO * presevanje;
	if (!FRONT_FACING) { NORMAL = -NORMAL; }
}
