type Palette = { primary: string; secondary: string }
export type Aurora = { setColors(palette: Palette): void; destroy(): void }

const VERTEX_SHADER = `
attribute vec2 position;
void main() {
    gl_Position = vec4(position, 0.0, 1.0);
}
`

const FRAGMENT_SHADER = `
precision highp float;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec3 u_primary;
uniform vec3 u_secondary;

float hash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
    );
}

float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    // Rotating every octave hides the grid that the noise is made of.
    mat2 rotation = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.5));
    for (int i = 0; i < 5; i++) {
        value += amplitude * noise(p);
        p = rotation * p * 2.0 + vec2(100.0);
        amplitude *= 0.5;
    }
    return value;
}

void main() {
    vec2 uv = gl_FragCoord.xy / u_resolution;
    vec2 st = vec2(uv.x * u_resolution.x / u_resolution.y, uv.y) * 1.2;

    // Noise that is warped by noise, twice, folds like silk.
    vec2 q = vec2(fbm(st + 0.015 * u_time), fbm(st + vec2(1.0)));
    vec2 r = vec2(
        fbm(st + 1.5 * q + vec2(1.7, 9.2) + 0.08 * u_time),
        fbm(st + 1.5 * q + vec2(8.3, 2.8) + 0.05 * u_time)
    );
    float density = fbm(st + 2.0 * r);

    // The step is narrow because opposite colours, such as cyan and pink, turn grey when mixed.
    float blend = smoothstep(0.45, 0.55, sin(r.x * 5.0 - u_time * 0.5) * 0.5 + 0.5);
    vec3 color = mix(u_primary, u_secondary, blend);

    float ridge = smoothstep(0.45, 0.65, density) * smoothstep(0.85, 0.65, density);
    color += color * pow(ridge, 1.5) * 2.0;
    // Scaling down instead of clipping keeps the ridges saturated.
    color /= max(1.0, max(color.r, max(color.g, color.b)));

    float vignette = smoothstep(1.1, 0.25, length(uv - vec2(0.5)));
    float alpha = smoothstep(0.35, 0.75, density) * vignette;
    // Fading the colour along with the alpha keeps the silk faint, and black between its folds.
    gl_FragColor = vec4(color * alpha, alpha * alpha);
}
`

function createProgram(gl: WebGLRenderingContext) {
    const program = gl.createProgram()
    for (const [type, source] of [
        [gl.VERTEX_SHADER, VERTEX_SHADER],
        [gl.FRAGMENT_SHADER, FRAGMENT_SHADER]
    ] as const) {
        const shader = gl.createShader(type)
        if (!shader) return null
        gl.shaderSource(shader, source)
        gl.compileShader(shader)
        gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program
    console.warn("[aurora]", gl.getProgramInfoLog(program))
    return null
}

/** "#5bcefa" to three numbers between 0 and 1. */
function toRgb(hex: string) {
    const value = Number.parseInt(hex.slice(1), 16)
    return [value >> 16, (value >> 8) & 255, value & 255].map((channel) => channel / 255)
}

/** Draws until it is destroyed, except while the tab is hidden. Null without WebGL. */
export function createAurora(canvas: HTMLCanvasElement): Aurora | null {
    const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false })
    const program = gl && createProgram(gl)
    if (!gl || !program) return null

    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const position = gl.getAttribLocation(program, "position")
    gl.enableVertexAttribArray(position)
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

    const resolution = gl.getUniformLocation(program, "u_resolution")
    const time = gl.getUniformLocation(program, "u_time")
    const primary = gl.getUniformLocation(program, "u_primary")
    const secondary = gl.getUniformLocation(program, "u_secondary")

    // One pixel per CSS pixel. The silk is too soft for more to be visible, and it costs a lot.
    const resize = () => {
        canvas.width = canvas.clientWidth
        canvas.height = canvas.clientHeight
        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.uniform2f(resolution, canvas.width, canvas.height)
    }
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)
    resize()

    let frame = 0
    const draw = (now: number) => {
        gl.uniform1f(time, now / 1000)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
        frame = requestAnimationFrame(draw)
    }
    const syncWithVisibility = () => {
        cancelAnimationFrame(frame)
        if (!document.hidden) frame = requestAnimationFrame(draw)
    }
    document.addEventListener("visibilitychange", syncWithVisibility)
    syncWithVisibility()

    return {
        setColors(palette) {
            gl.uniform3fv(primary, toRgb(palette.primary))
            gl.uniform3fv(secondary, toRgb(palette.secondary))
        },
        destroy() {
            cancelAnimationFrame(frame)
            resizeObserver.disconnect()
            document.removeEventListener("visibilitychange", syncWithVisibility)
            gl.getExtension("WEBGL_lose_context")?.loseContext()
        }
    }
}
