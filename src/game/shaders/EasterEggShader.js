import { Renderer } from 'phaser';

export const EASTER_MODES = [
    { id: 0, name: 'NOIR B&W' },
    { id: 1, name: 'VINTAGE SEPIA' },
    { id: 2, name: 'GAMEBOY MONO' },
    { id: 3, name: 'NEGATIVE' },
];

export class EasterEggPipeline extends Renderer.WebGL.Pipelines.PostFXPipeline {
    constructor(game) {
        super({
            game,
            name: 'EasterEggPipeline',
            renderTarget: true,
            fragShader: `
                precision mediump float;
                uniform sampler2D uMainSampler;
                varying vec2 outTexCoord;
                uniform float uMode;

                void main() {
                    vec4 c = texture2D(uMainSampler, outTexCoord);
                    float lum = dot(c.rgb, vec3(0.299, 0.587, 0.114));

                    if (uMode < 0.5) {
                        // Mode 0: High-contrast Black & White
                        float bw = smoothstep(0.08, 0.92, lum);
                        gl_FragColor = vec4(vec3(bw), c.a);
                    } else if (uMode < 1.5) {
                        // Mode 1: Warm Vintage Sepia
                        vec3 sepia = vec3(
                            dot(c.rgb, vec3(0.393, 0.769, 0.189)),
                            dot(c.rgb, vec3(0.349, 0.686, 0.168)),
                            dot(c.rgb, vec3(0.272, 0.534, 0.131))
                        );
                        gl_FragColor = vec4(clamp(sepia, 0.0, 1.0), c.a);
                    } else if (uMode < 2.5) {
                        // Mode 2: 4-Shade Classic Game Boy Monotone
                        vec3 gb;
                        if (lum < 0.22) {
                            gb = vec3(0.059, 0.220, 0.059); // #0f380f
                        } else if (lum < 0.48) {
                            gb = vec3(0.188, 0.384, 0.188); // #306230
                        } else if (lum < 0.75) {
                            gb = vec3(0.545, 0.675, 0.059); // #8bac0f
                        } else {
                            gb = vec3(0.608, 0.737, 0.059); // #9bbc0f
                        }
                        gl_FragColor = vec4(gb, c.a);
                    } else {
                        // Mode 3: Full Negative / Inverted
                        gl_FragColor = vec4(vec3(1.0) - c.rgb, c.a);
                    }
                }
            `,
        });
        this.mode = 0;
    }

    setMode(modeIndex) {
        this.mode = modeIndex;
    }

    onPreRender() {
        this.set1f('uMode', this.mode);
    }
}
