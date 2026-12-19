uniform sampler2D stars;
varying vec2 tex;
varying vec3 dir;

float hash(vec3 p) {
  p = fract(p * vec3(.1031,.1030,.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x+p.y)*p.z);
}

float noise3(vec3 p) {
  vec3 a = floor(p), d = fract(p);
  d = d*d*(3.-2.*d);
  vec3 s = vec3(1.,0.,0.);
  return mix(mix(mix(hash(a),hash(a+s),d.x),
                 mix(hash(a+s.yxz),hash(a+s.xxy),d.x),d.y),
             mix(mix(hash(a+s.yyx),hash(a+s.xyx),d.x),
                 mix(hash(a+s.yxx),hash(a+1.),d.x),d.y),d.z);
}

float clouds(vec3 p) {
  float v = 0., weight = .5;
  for(int i = 0; i < 6; ++i) {
    v += noise3(p)*weight;
    p = p.zxy*2.13+vec3(4.,1.,6.);
    weight *= .51;
  }
  return v;
}

void main(){
  vec3 d = normalize(dir);
  vec3 original = texture2D(stars, tex).rgb;
  vec3 sky = vec3(.013,.029,.079) + pow(original,vec3(.51)) * vec3(.52,.75,1.);
  float field = clouds(d*4.);
  float band = dot(d,normalize(vec3(-.11,1.,.29))) + .27;
  float haze = exp(-4.*abs(band+(field-.5)*.9));
  float dust = clouds(d*12.+vec3(field*4.2));
  sky += mix(vec3(.17,.075,.34), vec3(.012,.30,.59), smoothstep(-.9,-.15,d.x))
         * (haze+.18)*max(0.,dust*1.9-.38);
  sky += pow(max(0.,dust-.26),3.)*haze*vec3(1.5,1.9,1.8);
  vec3 p = d*320.;
  float star = hash(floor(p));
  sky += vec3(.8,.92,1.)*smoothstep(.96,1.,star)*(1.-smoothstep(.01,.34,length(fract(p)-.5)));

  // An angular disc, fixed to the sky at every camera position.
  vec3 planet = normalize(vec3(-.99,-.025,-.39));
  vec3 sun = normalize(vec3(.71,.66,-.26));
  vec3 offset = (d-planet)/.156;
  float dist = length(offset);
  float edge = exp(-max(0.,dist-1.)*6.);
  vec3 normal = normalize(offset - planet*sqrt(max(0., 1.-dist*dist)));
  float light = max(0.,dot(normal,sun));
  vec3 halo = vec3(.22,.62,1.)*(.11+.9*light);
  if(dist<1.002) {
    float land = clouds(normal*5.5);
    float vapor = clouds(normal*16.+land*3.);
    vec3 surface = mix(vec3(.018,.09,.22),vec3(.11,.35,.49),smoothstep(.46,.62,land));
    surface += smoothstep(.48,.76,vapor)*vec3(.61,.76,.82);
    surface = vec3(.018,.031,.068) + surface*(.06+light);
    surface += halo * pow(dist, 9.);
    sky = mix(surface,sky,smoothstep(.996,1.002,dist));
  }
  sky += halo*(edge*.29+exp(-abs(dist-1.)*110.)*.82);
  gl_FragColor=vec4(sky,1.);
}
