/* How surfaces look: soft light that wraps around round shapes, a glowing edge, and a skin for each material.
   It is added to the shaders of three.js once, before anything is drawn. A material asks for more with `look`. */
const T = window.THREE;

/* What a surface feels like. grain: how fine its texture is, bump: how rough, speck: how much the color varies,
   sheen: a bright edge as on velvet, gloss: a window reflected in it. */
const LOOKS = {
  toy: {},
  mochi: { grain: 34, bump: 0.13, speck: 0.05, sheen: 0.16 },
  cloud: { grain: 7, bump: 0.26, speck: 0.03, sheen: 0.4 },
  velvet: { grain: 60, bump: 0.12, speck: 0.07, sheen: 0.62 },
  jelly: { gloss: 0.13, sheen: 0.34 },
  plush: { grain: 46, bump: 0.36, speck: 0.08, sheen: 0.36 },
  cloth: { grain: 46, bump: 0.22, speck: 0.08, sheen: 0.24 },
  baked: { grain: 15, bump: 0.34, speck: 0.2 },
  gloss: { gloss: 0.6 },
  glaze: { grain: 9, bump: 0.05, gloss: 0.42 },
};

const { ShaderChunk } = T;
const add = (chunk, code) => {
  ShaderChunk[chunk] += `\n${code}\n`;
};
add(
  'common',
  `#ifdef LOOK
  varying vec3 vGrain;
  #endif`,
);
add(
  'begin_vertex',
  `#ifdef LOOK
  vGrain = position * vec3( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ), length( modelMatrix[ 2 ].xyz ) );
  #endif`,
);
add(
  'lights_pars_begin',
  `#ifdef LOOK
  uniform vec3 uGrain; // how fine, how rough, how much the color varies
  uniform vec2 uShine; // sheen, gloss
  uniform float uFine; // 0 leaves the texture out
  vec3 lookHash( vec3 p ) {
    p = fract( p * vec3( .1031, .1030, .0973 ) );
    p += dot( p, p.yxz + 33.33 );
    return fract( ( p.xxy + p.yxx ) * p.zyx );
  }
  vec3 lookNoise( vec3 p ) {
    vec3 i = floor( p ), f = fract( p );
    f = f * f * ( 3. - 2. * f );
    return mix(
      mix( mix( lookHash( i ), lookHash( i + vec3( 1, 0, 0 ) ), f.x ),
        mix( lookHash( i + vec3( 0, 1, 0 ) ), lookHash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
      mix( mix( lookHash( i + vec3( 0, 0, 1 ) ), lookHash( i + vec3( 1, 0, 1 ) ), f.x ),
        mix( lookHash( i + vec3( 0, 1, 1 ) ), lookHash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
  }
  #endif`,
);
add(
  'normal_fragment_maps',
  `#ifdef LOOK
  if ( uGrain.x * uFine > 0. ) {
    vec3 at = vGrain * uGrain.x;
    // Grain finer than a pixel would only flicker.
    float seen = 1. - smoothstep( .45, 1.3, length( fwidth( at ) ) );
    vec3 bump = lookNoise( at + 40. ) - .5;
    normal = normalize( normal + bump * uGrain.y * seen );
    diffuseColor.rgb *= 1. + bump.x * uGrain.z * seen;
  }
  #endif`,
);
add(
  'lights_fragment_end',
  `#if defined( STANDARD ) && NUM_DIR_LIGHTS > 0 && NUM_HEMI_LIGHTS > 0
  {
    vec3 sky = hemisphereLights[ 0 ].skyColor, key = directionalLights[ 0 ].color;
    float facing = saturate( dot( normal, geometry.viewDir ) );
    float lit = dot( normal, directionalLights[ 0 ].direction );
    float up = dot( normal, viewMatrix[ 1 ].xyz ) * .5 + .5;
    // Light that soaks in and comes out warmer where the shade begins.
    float edge = smoothstep( -.6, .1, lit ) * ( 1. - smoothstep( .1, .75, lit ) );
    reflectedLight.indirectDiffuse += diffuseColor.rgb * key * vec3( 1., .52, .46 ) * edge * .2;
    // The window behind lights the rim.
    float rim = 1. - facing;
    rim *= rim * rim;
    reflectedLight.indirectDiffuse += ( diffuseColor.rgb * .6 + .4 ) * sky * rim * ( .1 + up * .3 );
    #ifdef LOOK
      float soft = 1. - facing;
      reflectedLight.indirectDiffuse += ( diffuseColor.rgb * .75 + .25 ) * sky * soft * soft * uShine.x * ( .35 + up * .65 );
      vec3 back = reflect( - geometry.viewDir, normal );
      vec2 pane = vec2( dot( back, normalize( vec3( .84, 0., .54 ) ) ), dot( back, normalize( vec3( -.29, .84, .45 ) ) ) - .52 );
      pane = abs( pane + vec2( .02, 0. ) );
      float glint = ( 1. - smoothstep( .13, .2, pane.x ) ) * ( 1. - smoothstep( .17, .25, pane.y ) ) * step( 0., back.z + .3 );
      reflectedLight.indirectSpecular += sky * ( glint * uShine.y + rim * min( uShine.y, .25 ) );
    #endif
  }
  #endif`,
);
/* Very bright colors ease towards white, so that a white pet keeps its shape. */
add(
  'tonemapping_fragment',
  `#if defined( STANDARD ) || defined( SOFT_END )
  {
    vec3 over = max( gl_FragColor.rgb - .7, 0. );
    gl_FragColor.rgb = min( gl_FragColor.rgb, .7 ) + .3 * ( 1. - exp( - over / .22 ) );
  }
  #endif`,
);

/** Fine textures on every look, 1 or 0. */
export const FINE = { value: 1 };
/* All looks share one shader, and differ only in these numbers: the phone has little to prepare at the start. */
const withLook = function (shader) {
  Object.assign(shader.uniforms, this.userData.look, { uFine: FINE });
};
/** Give a material one of the LOOKS. */
export const dressUp = (material, look) => {
  const { grain = 0, bump = 0, speck = 0, sheen = 0, gloss = 0 } = LOOKS[look];
  if (look === 'toy') return material;
  material.defines.LOOK = '';
  material.userData.look = {
    uGrain: { value: new T.Vector3(grain, bump, speck) },
    uShine: { value: new T.Vector2(sheen, gloss) },
  };
  material.onBeforeCompile = withLook;
  return material;
};
