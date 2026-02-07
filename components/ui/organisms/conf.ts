// GLSL shader for the animated mesh gradient
export const SHADER = `
uniform vec2 resolution;
uniform float time;
uniform float noise;
uniform float blur;
uniform float contrast;
uniform vec4 color1;
uniform vec4 color2;
uniform vec4 color3;
uniform vec4 color4;

// Simplex noise function
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                        -0.577350269189626, 0.024390243902439);
    vec2 i  = floor(v + dot(v, C.yy));
    vec2 x0 = v -   i + dot(i, C.xx);
    vec2 i1;
    i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0))
                           + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy),
                            dot(x12.zw, x12.zw)), 0.0);
    m = m*m;
    m = m*m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
    vec3 g;
    g.x  = a0.x  * x0.x  + h.x  * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
}

// Smooth blending function
float smoothBlend(float t) {
    return t * t * (3.0 - 2.0 * t);
}

vec4 main(vec2 fragCoord) {
    vec2 uv = fragCoord / resolution;
    
    // Create flowing animation
    float flowTime = time * 0.3;
    
    // Generate organic movement patterns
    float n1 = snoise(uv * 2.0 + vec2(flowTime, 0.0)) * noise;
    float n2 = snoise(uv * 2.0 + vec2(0.0, flowTime * 0.8)) * noise;
    
    // Distort UV coordinates for organic feel
    vec2 distortedUV = uv + vec2(n1, n2) * 0.3;
    
    // Create gradient zones with smooth transitions
    float zone1 = smoothBlend(clamp(1.0 - length(distortedUV - vec2(0.0, 0.0)) * (1.2 - blur), 0.0, 1.0));
    float zone2 = smoothBlend(clamp(1.0 - length(distortedUV - vec2(1.0, 0.0)) * (1.2 - blur), 0.0, 1.0));
    float zone3 = smoothBlend(clamp(1.0 - length(distortedUV - vec2(0.0, 1.0)) * (1.2 - blur), 0.0, 1.0));
    float zone4 = smoothBlend(clamp(1.0 - length(distortedUV - vec2(1.0, 1.0)) * (1.2 - blur), 0.0, 1.0));
    
    // Add time-based movement to zones
    zone1 *= 0.8 + 0.2 * sin(time * 0.5);
    zone2 *= 0.8 + 0.2 * cos(time * 0.4);
    zone3 *= 0.8 + 0.2 * sin(time * 0.6 + 1.0);
    zone4 *= 0.8 + 0.2 * cos(time * 0.3 + 2.0);
    
    // Normalize weights
    float totalWeight = zone1 + zone2 + zone3 + zone4 + 0.001;
    zone1 /= totalWeight;
    zone2 /= totalWeight;
    zone3 /= totalWeight;
    zone4 /= totalWeight;
    
    // Blend colors
    vec4 finalColor = color1 * zone1 + color2 * zone2 + color3 * zone3 + color4 * zone4;
    
    // Apply contrast
    vec3 contrastColor = (finalColor.rgb - 0.5) * (1.0 + contrast) + 0.5;
    
    // Add subtle noise texture
    float grain = snoise(fragCoord * 0.5 + time * 10.0) * 0.02 * noise;
    contrastColor += grain;
    
    return vec4(clamp(contrastColor.r, 0.0, 1.0), 
                clamp(contrastColor.g, 0.0, 1.0), 
                clamp(contrastColor.b, 0.0, 1.0), 
                1.0);
}
`;
