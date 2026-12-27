// Stock Three requires explicit skinning chunks and light uniforms in ShaderMaterial.
import { UniformsLib, UniformsUtils } from "three";
export const skinHeader = "#include <skinning_pars_vertex>";
export const inkHeader = "#include <common>\n" + skinHeader;
export const prepareVertex = `
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>`;
export const positionExpr = "transformed",
    normalExpr = "objectNormal",
    shadowPosition = "vec4 worldPosition = at;";
export const colorFlags = { vertexColors: true },
    lightUniforms = () => UniformsUtils.clone(UniformsLib.lights);
