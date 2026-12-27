// All lengths are in bare crown-to-chin units; +Z is the face, +Y up.
// Each row is [height, horizontal half-width, skin front depth, rear depth].
// Cross sections come from ruler measurements of the bare front and near-profile.
export const rings=[
 [0,.004,.302,.299],[.014,.055,.312,.253],[.045,.135,.325,.15],
 [.085,.193,.346,.045],[.13,.236,.361,-.085],[.18,.258,.365,-.184],
 [.22,.28,.370,-.241],[.27,.302,.362,-.294],[.31,.319,.360,-.329],
 [.345,.335,.367,-.353],[.40,.350,.389,-.377],[.465,.375,.406,-.396],
 [.53,.398,.427,-.407],[.59,.410,.431,-.414],[.65,.408,.425,-.412],
 [.72,.396,.410,-.397],[.79,.369,.379,-.366],[.85,.332,.340,-.328],
 [.90,.283,.292,-.283],[.94,.226,.233,-.226],[.975,.145,.149,-.145],
 [.99,.091,.094,-.091],[1,.003,.003,-.003]
];
export const eye={inner:.076,outer:.292,innerY:.342,outerY:.364,upper:.036,lower:.070,irisX:.169,irisY:.340,irisRx:.053,irisRy:.059};
export const palette={skin:0xffe0cf,skinShade:0xf0a99d,innerEar:0xeeb3a3,ink:0x2c1c27,lash:0x301622,brow:0x53434b,sclera:0xfff1ed,irisTop:0x662536,iris:0xc04767,irisLight:0xf48299,pupil:0x642333,glint:0xffc3bf,hair:0x4c4357,hairDark:0x393244,hairLight:0x625a6e,rose:0xd78199,uniform:0x414158,collar:0x353346,stripe:0xc3bfcc,scarf:0xa64761};
