import { Effect } from "postprocessing";
import { Uniform } from "three";

/**
 * Linear exposure before tone mapping. postprocessing's ToneMappingEffect does not read
 * renderer.toneMappingExposure, so the look's exposure is applied here when post is on.
 */
export class ExposureEffect extends Effect {
  constructor(exposure = 1) {
    super(
      "ExposureEffect",
      /* glsl */ `
        uniform float exposure;
        void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
          outputColor = vec4(inputColor.rgb * exposure, inputColor.a);
        }`,
      { uniforms: new Map([["exposure", new Uniform(exposure)]]) },
    );
  }

  set exposure(value: number) {
    this.uniforms.get("exposure")!.value = value;
  }
}
