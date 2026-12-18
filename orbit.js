(function(){

  'use strict';
  const pi=Math.PI, clamp=t=>Math.max(0,Math.min(1,t)),mix=(a,b,t)=>a+(b-a)*t;
  const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const scale=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const mag=a=>Math.sqrt(dot(a,a)),unit=a=>scale(a,1/(mag(a)||1));
  const blend=(a,b,u)=>[mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u)];
  function frame(origin,dir,roll=0){
    const x=unit(dir),n=unit(cross(x,Math.abs(x[1])>.995?[0,0,1]:[0,1,0]));
    const y=add(scale(cross(n,x),Math.cos(roll)),scale(n,Math.sin(roll))),z=cross(x,y);
    const vec=(a,b,c)=>[a*x[0]+b*y[0]+c*z[0],a*x[1]+b*y[1]+c*z[1],a*x[2]+b*y[2]+c*z[2]];
    return {x,y,z,vec,point:(a,b,c)=>add(origin,vec(a,b,c))};
  }
  function model3d(low=false){
    const sides=low?9:14,cos=[],sin=[];
    for(let i=0;i<=sides;i++){cos.push(Math.cos(2*pi*i/sides));sin.push(Math.sin(2*pi*i/sides))}
    let v=new Float32Array(12*24000),ids=new Uint32Array(135000),size=0,count=0;
    const colors={};
    const color=h=>colors[h]||(colors[h]=h.slice(1).match(/../g).map(c=>parseInt(c,16)/255));
    function reserve(n,m){
      if(size+n*12>v.length){const a=new Float32Array(Math.max(v.length*2,size+n*12));a.set(v);v=a}
      if(count+m>ids.length){const b=new Uint32Array(Math.max(ids.length*2,count+m));b.set(ids);ids=b}
    }
    function put(x,y,z,nx,ny,nz,c,mat,u,t){
      v[size++]=x;v[size++]=y;v[size++]=z;
      v[size++]=nx;v[size++]=ny;v[size++]=nz;
      v[size++]=c[0];v[size++]=c[1];v[size++]=c[2];
      v[size++]=mat;v[size++]=u;v[size++]=t;
    }
    function mesh(vertices,normals,indices,hex,material){
      const offset=size/12,c=color(hex),mat=material==='metal'?1:material==='grip'?2:0;
      reserve(vertices.length/3,indices.length);
      for(let j=0;j<vertices.length;j+=3)put(vertices[j],vertices[j+1],vertices[j+2],normals[j],normals[j+1],normals[j+2],c,mat,0,0);
      for(const i of indices)ids[count++]=offset+i;
    }
    // Sweep a tube with a parallel-transport frame. Arc length, rather than
    // point index, controls the pitch of the three twisted strands.

    let guard=null;
    // Each interval encloses the corresponding rings of hook vertices and
    // their joining triangles. The recess is offset from the shaft axis.
    const solids=[
      [0,2,0,5.68],[2,5,0,7.62],[5,12.1,0,8.26],[12.06,13.25,0,7.49],
      [13.22,14.5,-1.35,6.02],[14.45,16.69,-2.55,5.36],
      [16.68,20.51,-3.16,5.14],[20.5,22.51,-2.64,5.3],
      [22.5,25.1,-2,5.52],[25,28.1,-1.4,5.71],[28,32.1,-.82,5.92],
      [32,43.1,-.15,6.27],[43,190,0,6.05],[186,194.4,0,7.62],
      [193,197.5,0,8.32],[195,207,0,12.7],[207,291,0,14.2],[291,400,0,16]
    ];
    // All coordinates in this routine are local to the hook. Validate the
    // entire chord, including the swept yarn radius, not just its endpoints.
    function clearance(q,r,refine=true,relax=false){
      const {tip,ax}=guard;
      const skin=r*1.041+.04, pad=skin+.36;
      const local=p=>{const d=minus(p,tip);return [dot(d,ax.x),dot(d,ax.y),dot(d,ax.z)]};
      const world=p=>ax.point(p[0],p[1],p[2]);
      function project(p){
        let x=p[0],y=p[1],z=p[2];
        if(x < -pad||x>400+pad||y*y+z*z>530)return p;
        // On the nose allow the cast-off loop to slide off the end,
        // never across the shaft centre.
        if(x<2){
          const rho=Math.sqrt(y*y+z*z);
          const stop=rho<5.68?-pad:rho<5.68+pad?-Math.sqrt(pad*pad-(rho-5.68)**2):2;
          if(x>stop&&rho<8.7)x=stop;
        }
        for(let iter=0;iter<3;iter++){
          let moved=false;
          for(const [a,b,cy,rad] of solids){
            const dx=Math.max(a-x,0,x-b);
            if(dx>=pad)continue;
            const dy=y-cy,sq=dy*dy+z*z;
            if(sq>=(rad+pad)**2)continue;
            const minR=rad+Math.sqrt(pad*pad-dx*dx);
            if(sq>=minR*minR-1e-7)continue;
            if(sq<1e-7)y=cy+minR;
            else{const k=minR/Math.sqrt(sq);y=cy+dy*k;z*=k}
            moved=true;
          }
          if(!moved)break;
        }
        return [x,y,z];
      }
      // A separating plane for each convex section also separates every
      // triangular face between the two circular cross-sections.
      function safe(a,b){
        const lo=Math.min(a[0],b[0]),hi=Math.max(a[0],b[0]);
        if(hi < -skin||lo>400+skin||Math.min(a[1],b[1])>22||Math.max(a[1],b[1])< -22||Math.min(a[2],b[2])>22||Math.max(a[2],b[2])< -22)return true;
        const my=(a[1]+b[1])*.5,mz=(a[2]+b[2])*.5,mx=(a[0]+b[0])*.5;
        for(const [l,h,cy,rad] of solids){
          if(hi<l-skin||lo>h+skin)continue;
          const dy=my-cy,rho=Math.sqrt(dy*dy+mz*mz);
          if(rho<.001)return false;
          const pa=((a[1]-cy)*dy+a[2]*mz)/rho-rad,pb=((b[1]-cy)*dy+b[2]*mz)/rho-rad;
          if(Math.min(pa,pb)>skin)continue;
          const dx=mx<l?mx-l:mx>h?mx-h:0;
          const dr=Math.max(0,rho-rad);
          const d=Math.sqrt(dr*dr+dx*dx);
          if(d<skin)return false;
          const cap=dx>0?h:l;
          if((a[0]-cap)*dx+pa*dr<skin*d||(b[0]-cap)*dx+pb*dr<skin*d)return false;
        }
        return true;
      }
      function span(a,b,n){
        if(safe(a,b)){q.push(world(b));return}
        const mid=blend(a,b,.5);
        if(mid[1]*mid[1]+mid[2]*mid[2]<.08){
          mid[1]=-a[2];mid[2]=a[1];
        }
        const c=project(mid);
        if(n>10){throw new Error("Unable to separate the hook and yarn")}
        span(a,c,n+1);span(c,b,n+1);
      }
      const points=q.map(p=>project(local(p)));
      if(!refine){for(let i=0;i<q.length;i++)q[i]=world(points[i]);return}
      // When a bend doubles back within one yarn diameter, remove the
      // hidden fold only if the shorter route also clears the whole hook.
      if(relax){
        for(let i=1;i<points.length-1;i++){
          const a=points[i-1],b=points[i],c=points[i+1];
          const u=minus(b,a),v=minus(c,b);
          if(dot(u,v)>=0||mag(u)+mag(v)>2*r||!safe(a,c))continue;
          points.splice(i,1);i=Math.max(0,i-2);
        }
      }
      q.length=0;q.push(world(points[0]));
      for(let i=1;i<points.length;i++)span(points[i-1],points[i],0);
    }


    // Make the neighbouring rings of a bend share a separating plane.
    // The bisector follows both adjoining edges even at unequal spacing.
    function bends(s){
      const {q,r,limits}=s,last=q.length-1;
      const dirs=s.spans.map(({i})=>unit(minus(q[i+1],q[i])));
      const axes=s.axes=q.map((p,i)=>!i?dirs[0]:i===last?dirs.at(-1):unit(add(dirs[i-1],dirs[i])));
      for(let i=0;i<last;i++){
        const edge=minus(q[i+1],q[i]),a=axes[i],b=axes[i+1];
        const reach=r*1.045*mag(cross(a,b));
        if(reach<.00001)continue;
        limits[i]=Math.min(limits[i],clamp(dot(edge,b)/reach));
        limits[i+1]=Math.min(limits[i+1],clamp(dot(edge,a)/reach));
      }
    }
    function nearBend(s,i,j){
      const {q,r,axes,limits}=s;
      const mid=blend(q[i+1],q[j],.5),normal=unit(minus(q[j],q[i+1]));
      const indices=[i,i+1,j,j+1];
      if(dot(minus(q[i],mid),normal)>=0||dot(minus(q[j+1],mid),normal)<=0)return false;
      for(const k of indices){
        const align=dot(normal,axes[k]);
        const reach=align<=0&&(k===0||k===q.length-1)?1:Math.sqrt(Math.max(0,1-align*align));
        if(reach<.001)continue;
        const d=Math.abs(dot(minus(q[k],mid),normal));
        limits[k]=Math.min(limits[k],d/(r*1.046*reach));
      }
      return true;
    }

    // A capsule around each span bounds the complete yarn cross section,
    // including the twisted surface and the end caps.
    const fixed=[];
    function strand(q,r){
      let u=0;
      const s={q,r,offset:size,arc:[0],limits:new Float64Array(q.length).fill(1),spans:[]};
      for(let i=0;i<q.length-1;i++){
        const a=q[i],b=q[i+1];
        u+=mag(minus(b,a));s.arc.push(u);
        s.spans.push({s,i,x:Math.min(a[0],b[0]),X:Math.max(a[0],b[0]),
          y:Math.min(a[1],b[1]),Y:Math.max(a[1],b[1]),z:Math.min(a[2],b[2]),Z:Math.max(a[2],b[2])});
      }
      return s;
    }
    function contact(A,B,final){
      const s=A.s,h=B.s,i=A.i,j=B.i,same=s===h;
      if(same){
        if(j<=i+1)return;
        if(s.arc[j+1]-s.arc[i]<15.9&&(!final||nearBend(s,i,j)))return;
      }
      const a=s.q[i],b=s.q[i+1],c=h.q[j],d=h.q[j+1];
      const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-c[0],vy=d[1]-c[1],vz=d[2]-c[2];
      let x=a[0]-c[0],y=a[1]-c[1],z=a[2]-c[2];
      const uu=ux*ux+uy*uy+uz*uz,vv=vx*vx+vy*vy+vz*vz,uv=ux*vx+uy*vy+uz*vz;
      const un=x*ux+y*uy+z*uz,vn=x*vx+y*vy+z*vz;
      const det=uu*vv-uv*uv;
      let t=det>1e-10?clamp((uv*vn-un*vv)/det):0;
      const l=vv>1e-10?clamp((vn+uv*t)/vv):0;
      t=uu>1e-10?clamp((uv*l-un)/uu):0;
      x+=t*ux-vx*l;y+=t*uy-vy*l;z+=t*uz-vz*l;
      const dist=Math.sqrt(x*x+y*y+z*z);
      const target=(s.r+h.r)*1.056;
      if(dist>=target)return;
      if(final){
        // Compress both strands only as far as needed for shared contact.
        const f=clamp((dist-.002)/target);
        s.limits[i]=Math.min(s.limits[i],f);s.limits[i+1]=Math.min(s.limits[i+1],f);
        h.limits[j]=Math.min(h.limits[j],f);h.limits[j+1]=Math.min(h.limits[j+1],f);
        return;
      }
      if(same&&s.arc[j]-s.arc[i+1]<7.5)return;
      // Resolve near contact before meshing. Move the two sides equally
      // on a free bight and leave the supporting fabric fixed.
      if(dist<.001){
        x=uy*vz-uz*vy;y=uz*vx-ux*vz;z=ux*vy-uy*vx;
        if(x*x+y*y+z*z<.001){x=0;y=0;z=1}
      }
      const k=(target-dist)*(same?.33:.6)/Math.sqrt(x*x+y*y+z*z);
      const apply=(p,w)=>{p[0]+=x*k*w;p[1]+=y*k*w;p[2]+=z*k*w};
      apply(a,1-t);apply(b,t);
      if(same){apply(c,l-1);apply(d,-l)}
    }
    function compress(s){
      // Each end cap shares the same limit as its end ring.
      for(let k=0;k<s.q.length+4;k++){
        const i=Math.max(0,Math.min(s.q.length-1,k-2)),f=s.limits[i];
        if(f===1)continue;
        const a=s.q[i],start=s.offset+k*(sides+1)*12;
        for(let j=start;j<start+(sides+1)*12;j+=12){
          v[j]=mix(a[0],v[j],f);v[j+1]=mix(a[1],v[j+1],f);v[j+2]=mix(a[2],v[j+2],f);
        }
      }
    }
    function contacts(s,final){
      const pad=11.3;
      for(const a of s.spans){
        const l=a.x-pad,h=a.X+pad,t=a.y-pad,b=a.Y+pad,n=a.z-pad,f=a.Z+pad;
        for(const other of fixed){
          if(other.x>h||other.X<l||other.y>b||other.Y<t||other.z>f||other.Z<n)continue;
          contact(a,other,final);
        }
        for(let j=a.i+2;j<s.spans.length;j++){
          const other=s.spans[j];
          if(other.x>h||other.X<l||other.y>b||other.Y<t||other.z>f||other.Z<n)continue;
          contact(a,other,final);
        }
      }
    }
    function respace(q){
      // Reparameterize by arc length. Folds on a single strand must not
      // be treated as neighbours just because they share a tube.
      const path=q.slice();q.length=0;q.push(path[0]);
      let carry=0;
      for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i],len=mag(minus(b,a));
        for(let d=3.65-carry;d<len;d+=3.65)q.push(blend(a,b,d/len));
        carry=(len+carry)%3.65;
      }
      if(carry<1.5&&q.length>1)q.pop();
      q.push(path.at(-1));
      }
    function formLive(q,r){
      respace(q);
      for(let k=0;k<11;k++){
        if(k===5||k===9)respace(q);
        const s=strand(q,r);
        contacts(s,false);
        const weight=k<5?.29:k<9?.17:.055;
        for(let i=1;i<q.length-1;i++){
          const p=q[i];
          for(let d=0;d<3;d++)p[d]+=weight*((q[i-1][d]+q[i+1][d])*.5-p[d]);
        }
        if(guard)clearance(q,r,k===10,k===10);
      }
      // Longitudinal projection may stretch individual samples. Split
      // long spans before the final contact pass, without moving the curve.
      for(let i=q.length-1;i>0;i--){
        const a=q[i-1],b=q[i],length=mag(minus(b,a));
        if(length>4.15){
          const count=Math.ceil(length/3.9);
          for(let j=count-1;j>=1;j--)q.splice(i,0,blend(a,b,j/count));
        }
      }
      const s=strand(q,r);
      bends(s);
      contacts(s,true);
      return s;
    }

    function tube(input,r,hex,material='yarn',live=false){
      const p=[];
      for(const a of input)if(!p.length||mag(minus(a,p.at(-1)))>.09)p.push(a);
      if(p.length<2)return;
      const q=[p[0]],c=color(hex),mat=material==='metal'?1:material==='grip'?2:0;
      for(let j=0;j<p.length-1;j++){
        const a=p[j-1]||p[j],b=p[j],e=p[j+1],f=p[j+2]||e;
        const d=mag(minus(e,b)),k=Math.min(10,Math.max(2,Math.ceil(d/(low?9:6))));
        const left=Math.min(.5,d/(mag(minus(e,a))||1)),right=Math.min(.5,d/(mag(minus(f,b))||1));
        for(let i=1;i<k;i++){
          const t=i/k,h=t*t*(3-2*t),u=left*t*(1-t)*(1-t),w=right*t*t*(t-1);
          q.push([0,1,2].map(l=>mix(b[l],e[l],h)+(e[l]-a[l])*u+(f[l]-b[l])*w));
        }
        q.push(e);
      }
      if(guard&&mat===0)clearance(q,r);
      const strandData=live?formLive(q,r):strand(q,r);
      const stride=sides+1;
      reserve((q.length+4)*stride,(q.length+4)*sides*6);
      let tangent=unit(minus(q[1],q[0]));
      let n=unit(cross(tangent,Math.abs(tangent[1])>.9?[1,0,0]:[0,1,0])),u=0;
      const first=size/12;
      function section(pos,axial,swell,angle,across=n,h=cross(tangent,n)){
        const start=size/12,base=add(pos,scale(tangent,r*axial));
        const sinCap=Math.sin(angle),cosCap=Math.cos(angle);
        for(let j=0;j<=sides;j++){
          const x=across[0]*cos[j]+h[0]*sin[j],y=across[1]*cos[j]+h[1]*sin[j],z=across[2]*cos[j]+h[2]*sin[j];
          const t=2*pi*j/sides;
          const twist=mat===0?1+.04*Math.cos(3*t-u*.94):1,rad=r*swell*twist;
          const k=across===n?cosCap:1/(Math.sqrt(x*x+y*y+z*z)||1);
          put(base[0]+rad*x,base[1]+rad*y,base[2]+rad*z,x*k+tangent[0]*sinCap,y*k+tangent[1]*sinCap,z*k+tangent[2]*sinCap,c,mat,u,t);
          if(start!==first&&j){
            const b=start+j,d=b-stride;
            ids[count++]=d-1;ids[count++]=d;ids[count++]=b;
            ids[count++]=d-1;ids[count++]=b;ids[count++]=b-1;
          }
        }
      }
      section(q[0],-1,0,-pi/2);section(q[0],-.7,.72,-.77);
      for(let j=0;j<q.length;j++){
        if(j)u+=mag(minus(q[j],q[j-1]));

        if(live&&j&&j+1<q.length){
          // A miter lies in the bisector plane. Looking down either
          // segment, its projected vertices keep the same angular order.
          // This prevents crossed faces on the inside of a tight bend.
          const mid=strandData.axes[j],cosine=dot(tangent,mid);
          const project=w=>minus(scale(w,cosine),scale(tangent,dot(w,mid)));
          const across=project(n),other=project(cross(tangent,n));
          section(q[j],0,1,0,across,other);
          const reflected=minus(n,scale(mid,2*dot(n,mid)));
          tangent=unit(minus(q[j+1],q[j]));
          n=unit(cross(cross(tangent,reflected),tangent));
          continue;
        }
        const axis=minus(q[j+1]||q[j],q[j-1]||q[j]);
        if(dot(axis,axis)>.0001)tangent=unit(axis);
        let lateral=cross(tangent,n);
        if(dot(lateral,lateral)<1e-6)lateral=cross(tangent,Math.abs(tangent[1])>.9?[1,0,0]:[0,1,0]);
        n=unit(cross(lateral,tangent));
        section(q[j],0,1,0);
      }
      section(q.at(-1),.7,.72,.77);section(q.at(-1),1,0,pi/2);
      if(live){compress(strandData);for(const edge of fixed)if(!edge.i)compress(edge.s)}
      else fixed.push(...strandData.spans);
    }
    const g={frame,mesh,tube,hook(tip,dir,roll){g.guard(tip,frame(tip,dir,roll));g.focus=add(tip,scale(unit(dir),32));hook3d(g,tip,dir,roll)},guard(tip,ax){guard={tip,ax}},clear(){size=count=0;guard=null;fixed.length=0},
      get data(){return v.subarray(0,size)},get indices(){return ids.subarray(0,count)}};
    return g;
  }
  function camera3d(width,height,cam,left){
    const {yaw,pitch,zoom,dx,dy}=cam;
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),mirror=left?-1:1;
    const a=[cy*mirror,0,sy],b=[-sy*sp*mirror,cp,cy*sp],d=[-sy*cp*mirror,-sp,cy*cp];
    const factor=Math.min(width/378,height/223)*zoom;
    const target=cam.target||[200,109,0];
    return [a,b,d].flatMap((axis,j)=>[...scale(axis,factor),[width*(.5+dx),height*(.5+dy),0][j]-factor*dot(axis,target)]);
  }


  function hardware3d(canvas){
    const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,depth:true,stencil:false,premultipliedAlpha:false,preserveDrawingBuffer:false});
    if(!gl)return null;
    const program=gl.createProgram();
    function shader(type,body){
      const s=gl.createShader(type);
      gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+body);
      gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program,s);gl.deleteShader(s);
    }
    shader(gl.VERTEX_SHADER,`
      layout(location=0) in vec3 pos; layout(location=1) in vec3 normal;
      layout(location=2) in vec3 rgb; layout(location=3) in vec3 surface;
      uniform vec4 uX,uY,uZ; uniform vec2 size;
      out vec3 N; out vec3 col; out vec3 detail;
      void main(){
        vec4 p=vec4(pos,1.);
        vec2 v=vec2(dot(p,uX),dot(p,uY))/size;
        gl_Position=vec4(2.*v.x-1.,1.-2.*v.y,-dot(p,uZ)/(600.*length(uZ.xyz)),1.);
        N=vec3(dot(normal,uX.xyz),dot(normal,uY.xyz),dot(normal,uZ.xyz));
        col=rgb; detail=surface;
      }`);
    shader(gl.FRAGMENT_SHADER,`
      in vec3 N; in vec3 col; in vec3 detail; out vec4 outColor;
      void main(){
        vec3 n=normalize(N);
        float light=dot(n,normalize(vec3(-.38,-.64,.73)));
        float shine=max(0.,dot(n,normalize(vec3(-.24,-.48,.91))));
        float edge=1.-abs(n.z);
        vec3 c;
        if(detail.x<.5){
          float phi=3.*detail.z-.94*detail.y;
          float twist=cos(phi)*.065-.14*pow(.5-.5*cos(phi),6.);
          float filament=.022*sin(phi*4.+detail.y*.57);
          c=col*(.78+.33*light+twist+filament)+.076*pow(shine,7.)+.05*edge*edge;
        }else if(detail.x<1.5){
          float band=abs(n.y-.41);
          float spec=pow(max(0.,dot(n,normalize(vec3(0.,-.48,1.)))),38.);
          c=col*(.68+.30*light+.09*sin(8.*n.y))+.39*spec+.3*exp(-34.*band)+.12*edge;
        }else c=col*(.77+.28*light)+.18*pow(shine,15.)+.055*edge;
        outColor=vec4(c,1.);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    const vb=gl.createBuffer(),ib=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
    for(let i=0;i<4;i++){
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,3,gl.FLOAT,false,48,i*12);
    }
    const loc=['uX','uY','uZ','size'].map(k=>gl.getUniformLocation(program,k));
    return {
      draw(v,ind,view,dirty=true){
        gl.viewport(0,0,canvas.width,canvas.height);
        gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        for(let j=0;j<3;j++)gl.uniform4fv(loc[j],view.slice(j*4,j*4+4));
        gl.uniform2f(loc[3],canvas.width,canvas.height);
        if(dirty){
          gl.bufferData(gl.ARRAY_BUFFER,v,gl.DYNAMIC_DRAW);
          gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ind,gl.DYNAMIC_DRAW);
        }
        gl.drawElements(gl.TRIANGLES,ind.length,gl.UNSIGNED_INT,0);
      },
      dispose(){gl.deleteBuffer(vb);gl.deleteBuffer(ib);gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext()}
    };
  }

function software3d(canvas) {
  const ctx = canvas.getContext('2d');
  let width = 0, height = 0, image, depth, screen = new Float32Array(0);

  function draw(vertices, indices, view) {
    const w = canvas.width, h = canvas.height;
    if (!w || !h) return;
    if (!image || w !== width || h !== height) {
      width = w;
      height = h;
      image = ctx.createImageData(w, h);
      depth = new Float32Array(w * h);
    }
    const pixels = image.data;
    pixels.fill(0);
    depth.fill(-Infinity);

    // Subtract a half pixel once so integer raster coordinates sample pixel centers.
    if (screen.length < vertices.length / 2)
      screen = new Float32Array(Math.max(vertices.length / 2, screen.length * 2));
    const s = screen, v = vertices, m = view;
    const scale = 1 / Math.hypot(m[0], m[1], m[2]);
    for (let i = 0, j = 0; i < v.length; i += 12, j += 6) {
      const x = v[i], y = v[i+1], z = v[i+2];
      const a = v[i+3], b = v[i+4], c = v[i+5];
      s[j]   = m[0]*x + m[1]*y + m[2]*z + m[3] - .5;
      s[j+1] = m[4]*x + m[5]*y + m[6]*z + m[7] - .5;
      s[j+2] = m[8]*x + m[9]*y + m[10]*z + m[11];
      s[j+3] = (m[0]*a + m[1]*b + m[2]*c) * scale;
      s[j+4] = (m[4]*a + m[5]*b + m[6]*c) * scale;
      s[j+5] = (m[8]*a + m[9]*b + m[10]*c) * scale;
    }
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i]*6, b = indices[i+1]*6, c = indices[i+2]*6;
      const ax=s[a], ay=s[a+1], bx=s[b], by=s[b+1], cx=s[c], cy=s[c+1];
      const left=Math.max(0,Math.ceil(Math.min(ax,bx,cx)));
      const right=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)));
      const top=Math.max(0,Math.ceil(Math.min(ay,by,cy)));
      const bottom=Math.min(h-1,Math.floor(Math.max(ay,by,cy)));
      if (left > right || top > bottom) continue;
      const area=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
      if (Math.abs(area)<1e-8) continue;

      // Signed area supports either winding. Step the two barycentric weights
      // horizontally and vertically rather than recomputing them per pixel.
      const px=(cy-ay)/area, py=(ax-cx)/area, qx=(ay-by)/area, qy=(bx-ax)/area;
      let p0=(left-ax)*px+(top-ay)*py, q0=(left-ax)*qx+(top-ay)*qy;
      const z=s[a+2], zb=s[b+2]-z, zc=s[c+2]-z;
      const nx=s[a+3], ny=s[a+4], nz=s[a+5];
      const nbx=s[b+3]-nx, nby=s[b+4]-ny, nbz=s[b+5]-nz;
      const ncx=s[c+3]-nx, ncy=s[c+4]-ny, ncz=s[c+5]-nz;
      const A=2*a, B=2*b, C=2*c, material=v[A+9];
      const red=v[A+6], green=v[A+7], blue=v[A+8];
      const rb=v[B+6]-red, gb=v[B+7]-green, bb=v[B+8]-blue;
      const rc=v[C+6]-red, gc=v[C+7]-green, bc=v[C+8]-blue;
      let phase=0, phaseB=0, phaseC=0, twist=0;
      if (!material) {
        // Unwrap around the tube seam and fade out subpixel plies on edge-on yarn.
        const theta=v[A+11];
        let tb=v[B+11]-theta, tc=v[C+11]-theta;
        tb-=Math.round(tb/(2*Math.PI))*2*Math.PI;
        tc-=Math.round(tc/(2*Math.PI))*2*Math.PI;
        phase=3*theta-.94*v[A+10];
        phaseB=3*tb-.94*(v[B+10]-v[A+10]);
        phaseC=3*tc-.94*(v[C+10]-v[A+10]);
        const tx=phaseB*px+phaseC*qx, ty=phaseB*py+phaseC*qy;
        twist=Math.max(0,1-.1*(tx*tx+ty*ty));
      }
      for (let y=top;y<=bottom;y++,p0+=py,q0+=qy) {
        let p=p0, q=q0, at=y*w+left;
        for (let x=left;x<=right;x++,p+=px,q+=qx,at++) {
          if (p<-.000001 || q<-.000001 || p+q>1.000001) continue;
          const d=z+zb*p+zc*q;
          if (d<=depth[at]) continue;
          depth[at]=d;
          let X=nx+nbx*p+ncx*q, Y=ny+nby*p+ncy*q, Z=nz+nbz*p+ncz*q;
          const inv=1/Math.sqrt(X*X+Y*Y+Z*Z+1e-12);
          X*=inv; Y*=inv; Z=Math.abs(Z)*inv;
          const light=-.43*X-.55*Y+.715*Z;
          const key=Math.max(0,-.34*X-.43*Y+.836*Z);
          const k2=key*key, k4=k2*k2, k8=k4*k4;
          let shade, shine;
          if (material===1) {
            const fill=Math.max(0,.64*X+.33*Y+.693*Z);
            const f2=fill*fill, f4=f2*f2, f8=f4*f4;
            const k16=k8*k8, f16=f8*f8;
            shade=.68+.27*light+.12*Z;
            shine=.60*k16*k16*k16+.41*f16*f16+.14*(1-Z)*(1-Z);
          } else if (material===2) {
            shade=.72+.26*light+.06*Z;
            shine=.12*k8*k8;
          } else {
            const wave=twist ? Math.sin(phase+p*phaseB+q*phaseC) : 0;
            shade=.76+.245*light+.075*Z+twist*(.064*wave-.034*wave*wave+.017);
            shine=.048*k8+.045*(1-Z)*(1-Z);
          }
          const out=at*4;
          pixels[out]   = 255*((red+rb*p+rc*q)*shade+shine);
          pixels[out+1] = 255*((green+gb*p+gc*q)*shade+shine);
          pixels[out+2] = 255*((blue+bb*p+bc*q)*shade+shine);
          pixels[out+3] = 255;
        }
      }
    }
    ctx.putImageData(image,0,0);
  }

  return { draw, dispose() { image = depth = null; screen = new Float32Array(0); } };
}
// Local +X points toward the grip. The open side of the hook is local +Y.
function hook3d(g, tip, direction, roll = 0) {
  if (!hook3d.parts) {
    const parts = [], segments = 24
    // Each station locates the back, lip and half-width independently.
    // The last two values soften the cross section into a rounded flat.
    function loft(stations, color, material) {
      const v = [], n = [], ix = []
      for (const [x, lo, hi, width, flat = 0, seat = 0] of stations) {
        for (let j = 0; j < segments; j++) {
          const u = j * 2 * Math.PI / segments, c = Math.cos(u), s = Math.sin(u)
          const edge = c * (1 + (flat + (c > 0 ? seat : 0)) * s * s)
          v.push(x, (lo + hi + (hi - lo) * edge) / 2, width * s * (1 + flat * c * c))
        }
      }
      const unit = (x, y, z) => {
        const len = Math.hypot(x, y, z) || 1
        return [x / len, y / len, z / len]
      }
      const tangent = (a, b) => unit(v[3*b] - v[3*a], v[3*b+1] - v[3*a+1], v[3*b+2] - v[3*a+2])
      for (let i = 0; i < stations.length; i++) {
        const last = i === stations.length - 1, pole = !stations[i][3]
        for (let j = 0; j < segments; j++) {
          const a = i * segments + j, b = i * segments + (j + 1) % segments
          const prev = i * segments + (j + segments - 1) % segments
          if (pole) n.push(i ? 1 : -1, 0, 0)
          else {
            const [, ty, tz] = tangent(prev, b)
            const left = i ? tangent(a - segments, a) : [0,0,0]
            const right = last ? [0,0,0] : tangent(a, a + segments)
            const dx = left[0] + right[0], dy = left[1] + right[1], dz = left[2] + right[2]
            n.push(...unit(ty * dz - tz * dy, tz * dx, -ty * dx))
          }
          if (!last) {
            if (!pole) ix.push(a, b, a + segments)
            if (stations[i + 1][3]) ix.push(b, b + segments, a + segments)
          }
        }
      }
      parts.push({v, n, ix, color, material})
    }
    // Blunt nose, upturned lip, concave bowl and gently flared throat.
    // A radius-4.5 strand seats at (18,5,0), clear of the inner bevel.
    loft([
      [0,.4,.4,0], [.14,-.9,1.77,1.15], [.48,-2.06,3.06,2.10],
      [1,-3.27,4.29,3.03], [2,-4.62,5.63,4.05], [3.4,-5.71,6.77,4.92],
      [5,-6.47,7.55,5.52], [7,-6.94,8.02,5.92], [9,-7.12,8.19,6.08],
      [10.35,-7.17,8.14,6.02], [11.25,-7.18,7.92,5.91],
      [12.06,-7.18,7.40,5.77], [12.62,-7.18,6.58,5.62],
      [12.92,-7.18,5.56,5.52], [13.22,-7.18,4.35,5.43,0,.04],
      [13.7,-7.17,3.1,5.31,0,.10], [14.45,-7.16,1.93,5.20,0,.18],
      [15.47,-7.14,1.02,5.09,0,.25], [16.68,-7.11,.46,5.02,0,.30],
      [18,-7.06,.27,5,0,.32], [19.2,-7,.39,5.01,0,.30],
      [20.5,-6.94,.80,5.06,0,.27], [22.5,-6.84,1.68,5.18,0,.22],
      [25,-6.70,2.82,5.37,0,.16], [28,-6.54,3.93,5.58,0,.10],
      [32,-6.33,4.96,5.80,0,.04], [37,-6.13,5.67,5.95],
      [43,-6.02,5.97,6], [50,-6,6,6], [190,-6,6,6]
    ], '#b9c2cf', 'metal')
    // Brushed ferrule and a slim copper band at the grip.
    loft([
      [186,-5.95,5.95,5.95], [186.3,-6.84,6.84,6.84], [187,-7.37,7.37,7.37],
      [188,-7.55,7.55,7.55], [193,-7.55,7.55,7.55], [194.4,-7.32,7.32,7.32]
    ], '#e0d8cb', 'metal')
    loft([
      [193,-7.45,7.45,7.45], [193.4,-8.03,8.03,8.03], [194,-8.25,8.25,8.25],
      [196.8,-8.25,8.25,8.25], [197.5,-7.85,7.85,7.85]
    ], '#ba7d4b', 'metal')
    // The thumb rest widens across the palm and flattens in depth.
    loft([
      [195,-8.1,8.1,8.1], [195.6,-9.2,9.2,9.2], [196.8,-10.25,10.25,10.25],
      [199,-11.19,11.19,11.16], [202,-11.88,11.88,11.78,.02],
      [207,-12.47,12.4,12.04,.06], [214,-13.1,12.9,11.64,.11],
      [223,-13.6,13.15,10.46,.18], [235,-13.65,13.2,9.28,.23],
      [247,-13.31,13,9.04,.25], [260,-12.95,12.71,9.65,.23],
      [274,-12.81,12.64,10.79,.17], [291,-13.18,13.10,12.04,.12],
      [316,-14.22,14.5,13.42,.08], [338,-14.82,15.51,14.05,.06],
      [355,-14.71,15.64,14.14,.05], [370,-13.96,14.96,13.65,.04],
      [381,-12.84,13.71,12.65,.03], [388,-11.63,12.25,11.56,.02],
      [392,-10.3,10.7,10.16], [395,-8.54,8.74,8.37],
      [397.2,-6.45,6.58,6.34], [398.8,-4.28,4.32,4.14],
      [399.7,-2.18,2.18,2.1], [400,0,0,0]
    ], '#efad70', 'grip')
    hook3d.parts = parts
  }
  const length = Math.hypot(...direction)
  const f = g.frame(tip, length ? direction.map(x => x / length) : [1,0,0], roll)
  const a = f.vec(1,0,0), b = f.vec(0,1,0), c = f.vec(0,0,1), origin = f.point(0,0,0)
  function transform(source, tx = 0, ty = 0, tz = 0) {
    const out = new Array(source.length)
    for (let k = 0; k < source.length; k += 3) {
      const x = source[k], y = source[k+1], z = source[k+2]
      out[k]   = tx + x*a[0] + y*b[0] + z*c[0]
      out[k+1] = ty + x*a[1] + y*b[1] + z*c[1]
      out[k+2] = tz + x*a[2] + y*b[2] + z*c[2]
    }
    return out
  }
  for (const {v,n,ix,color,material} of hook3d.parts)
    g.mesh(transform(v, ...origin), transform(n), ix, color, material)
}
function ring3d(g, step, t, magic) {
  const n=step.state.stage, pi=Math.PI;
  const pink='#d7507c', berry='#b93266', mint='#5eaea6', green='#128477';
  const V=(a,b,u)=>a.map((x,i)=>mix(x,b[i],u));
  const blend=(a,b,u)=>a.map((p,i)=>V(p,b[i],u));
  const phase=(u,a,b)=>ease(clamp((u-a)/(b-a)));
  const norm=a=>{const d=Math.hypot(...a);return a.map(x=>x/d)};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  function basis(head,d){
    const ex=norm(d),ey=norm([0,1,0].map((v,i)=>v-ex[1]*ex[i])),ez=cross(ex,ey);
    return (x,y,z)=>head.map((p,i)=>p+x*ex[i]+y*ey[i]+z*ez[i]);
  }
  const tube=(points,color=pink,r=4.6)=>g.tube(points,r,color);
  // Ease the bend where two long taut sections meet without changing
  // either end or the sampled arc over the hook.
  function curved(points){
    points=points.filter((p,i)=>!i||p.some((v,k)=>Math.abs(v-points[i-1][k])>1e-7));
    const smooth=[points[0]];
    for(let i=1;i<points.length-1;i++){
      const p=points[i],a=points[i-1],b=points[i+1];
      const L=Math.hypot(...a.map((v,j)=>v-p[j])),R=Math.hypot(...b.map((v,j)=>v-p[j]));
      const d=Math.min(5.8,L*.3,R*.3);
      if(d<1.2){smooth.push(p);continue}
      smooth.push(V(p,a,d/L),V(p,b,d/R));
    }
    smooth.push(points.at(-1));
    return smooth;
  }
  // Local coordinates place the two legs on opposite sides of the steel.
  // The arc grows to shaft diameter only after it clears the narrower throat.
  function crown(P,x,r=11.5,lift=1) {
    return Array.from({length:9},(_,i)=>{
      const a=(i-4)*pi/8;
      const spread=11.5+6*Math.sin(pi*lift);
      return P(x+(i-4)*.52,-r*mix(1,Math.cos(a),lift),spread*Math.sin(a));
    });
  }
  const straight=[1,0,0];
  // An overhead view of the six completed stitches. Every post dips under
  // both strands of the core, then passes in front to reach the upper V.
  if(magic&&n>=4){
    const u=n===5?t:0, R=mix(36,14,u),T=R+30,C=[198,128,0];
    function polar(a,r,z){
      return [C[0]+Math.sin(a)*r,C[1]-Math.cos(a)*r,z+4*Math.sin(a)+2*Math.sin(2*a)];
    }
    const circle=(r,angle,depth)=>Array.from({length:37},(_,j)=>polar(angle(j/36),r(j/36),depth(j/36)));
    // A continuous spiral leaves a gap of one yarn diameter between turns.
    const inner=circle(f=>R+10*f,f=>-2*pi*f,f=>-3+2*f);
    const outer=circle(f=>R+10+10*f,f=>-2*pi*f,f=>-1+2*f);
    const exit=outer[36];
    const cap=T+6,top=128-cap,head=[145,top-31,22];
    g.hook(head,straight,0);
    tube(inner,mint,4.4);
    tube([...outer,[166,exit[1]-3,5],[128-23*u,exit[1]+6,10],[87-35*u,exit[1]+22,16],[58-40*u,exit[1]+23,22]],green,4.4);
    const done=n===4?Math.min(6,1+Math.floor(t*5.999)):6;
    for(let i=6-done;i<6;i++){
      const a=(i+1)*pi/3;
      const p=(offset,r,z)=>polar(a+offset,r,z);
      const shade=n===4&&i===6-done&&t<.98?berry:pink;
      const root=R-9;
      const under=[p(-.28,T,-6),p(-.19,R+22,-13),p(-.08,R+4,-15),
        p(0,root+3,-10),p(0,root,-1),p(.02,root+3,9),p(.09,R+10,12),
        p(.17,R+22,13),p(.24,T,6)];
      tube(under,shade,4.1);
      // The V is tipped forward. Its two ends join its neighboring Vs.
      tube([p(-pi/6,T-3,0),p(-.28,T,-6),p(0,cap,-6),p(.3,T,-6),
        p(pi/6,T-3,0),p(.24,T,6),p(0,cap,6),p(-.28,T,6),p(-pi/6,T-3,0)],shade,4.1);
    }
    const P=basis(head,straight);
    tube([[-14,32,-26],[67,18,-21],[146,top-18,-9],[191,top-7,3],
      ...crown(P,53),[205,top-10,30],[198,top,6]]);
    return;
  }
  const wrap=n===0?t:1,reach=n===1?t:n>1?1:0,pull=n===2?t:n>2?1:0;
  const cinch=!magic&&n===3?t:0;
  const loose=[[211,92,-11],[182,89,-6],[149,99,-5],[132,137,-6],
    [147,175,3],[193,190,11],[238,174,15],[257,138,14],[245,108,8]];
  // The circle tips out of the picture plane as it tightens. Its near and
  // far edges end up around the two vertical legs of the knot.
  const snug=[[211,85,16],[199,81,4],[185,80,8],[182,78,22],
    [185,76,37],[195,75,48],[208,76,46],[214,79,36],[215,80,24]];
  const core=blend(loose,snug,cinch);
  const startTail=[[245,108,8],[268,87,15],[310,69,24],[339,79,31],[361,106,29]];
  const crossTail=[[245,108,8],[218,79,8],[173,74,-1],[118,94,10],[61,139,23]];
  const pulledTail=[[215,80,24],[221,100,3],[173,135,-29],[99,153,3],[23,174,14]];
  const tail=blend(blend(startTail,crossTail,wrap),pulledTail,cinch);
  const gather=Math.sin(cinch*pi);
  tail[1]=tail[1].map((v,i)=>v+gather*[7.3,1.6,-3.6][i]);
  tail[2]=tail[2].map((v,i)=>v+gather*[13.6,-12.5,-8.8][i]);
  tail.forEach((p,i)=>{p[2]+=Math.sin(wrap*pi)*i*8;p[1]-=Math.sin(wrap*pi)*i*8});
  // Keep one strand running from the ball over the hook into the crossed
  // circle. A point at the bottom of the hook bowl is 5.8 units from its
  // centreline. Slide the bight along the widening throat before rolling.
  function bight(P,s) {
    const d=18+35*s, spread=phase(d,18,37);
    return Array.from({length:13},(_,i)=>{
      const u=(i-6)/6,theta=1.95*u;
      const x=d+mix(2*u+5*u*u*u,6*u,spread);
      const y=mix(-5.8-6*u*u,-11.5*Math.cos(theta),spread);
      const z=mix(11.5*u,11.5*Math.sin(theta),spread);
      return P(x,y,z);
    });
  }
  const feed=[[-48,32,-49],[52,28,-50]];
  const raised=[145,53,26];
  const entry=[111,62,-50],axis=[1,.76,.77];
  const center=[197,135,42],behind=[176,128,-15];
  const catchArc=bight(basis(entry,axis),0);
  const seat=[[164,100,-24],[179,110,-10],[184,110,9],[186,92,21]];
  const anchor=[[214,82,40],[223,103,25],[223,106,2]];
  const pressure=V([86,41,-65],[109,55,-28],phase(pull,.13,.51));

  function show(head,dir,roll,thread) {
    g.hook(head,dir,roll);
    tube(core,mint);
    tube(tail,green);
    tube(curved(thread));
  }
  if(magic&&n===3){
    // Keep the first loop threaded over the ring. The yarn-over is formed
    // by the free length leading to the ball, before that first loop.
    const under=phase(t,0,.20),draw=phase(t,.36,.72);
    const clear=phase(t,.64,.86),raise=phase(t,.72,1);
    const head=[145-17*under+104*draw-87*raise,53+9*under-10*draw-13*raise,26];
    const P=basis(head,straight);
    const lead=bight(P,phase(t,.74,.99));
    // The feed already runs below the crossed strands. Pick up its exposed
    // leg and sweep it around the nose, leaving the crossing in place.
    const exposed=Array.from({length:13},()=>seat[2]);
    const sweep=Array.from({length:13},(_,i)=>V([109,43,8],[115,45,48],i/12));
    const above=Array.from({length:13},(_,i)=>V([123,37,6],[149,39,46],i/12));
    const winding=blend(blend(blend(exposed,sweep,phase(t,0,.12)),above,phase(t,.12,.21)),lead,phase(t,.20,.36));
    // The loop still on the shaft opens enough to admit both the hook head
    // and the caught strand. Once the head has gone through, the old loop
    // tips inward around the two legs of the new loop to make a chain.
    const wide=phase(t,.32,.48)*(1-clear);
    const r=11.5+12*wide;
    const old=Array.from({length:13},(_,i)=>{
      const u=(i-6)/6,a=1.95*u;
      const running=[198+6*u,head[1]-r*Math.cos(a),26+r*Math.sin(a)];
      const secure=[198-14*Math.cos(a),73+3*u,30+16*Math.sin(a)];
      return V(running,secure,clear);
    });
    const throat=phase(t,.44,.62),gate=phase(t,.58,.76);
    // Let both sides of the new bight travel through the open loop before
    // seating the chain. Points to its left remain on the supply side.
    const inLeg=V([180,56,15],[192,81,24],gate);
    const outLeg=V([180,65,38],[207,88,35],gate);
    const entering=V(V(seat[2],[100,38,-16],under),[135,51,17],throat);
    const through=V(entering,inLeg,throat);
    const returning=V(seat[2],V([155,78,43],outLeg,throat),under);
    const oldBack=V(seat[3],[188,96,20],clear);
    const oldFront=V(anchor[0],[211,92,41],clear);
    const bridge=V(seat[2],[190,101,30],under);
    const low=V(seat[2],[182,108,35],under);
    const takeUp=blend(seat.slice(0,3),[[86,40,-40],[90,41,-28],[96,42,-22]],phase(t,0,.12));
    takeUp.forEach((p,j)=>{p[0]-=10*Math.sin(pi*under);p[2]-=(2-j)*12*Math.sin(pi*under)});
    show(head,straight,pi*under*(1-phase(raise,.60,.94)),
      [...feed,[82,40,-41],...takeUp,entering,through,...winding,returning,low,bridge,oldBack,...old,oldFront,anchor[1],anchor[2],core[0]]);
    return;
  }
  const enter=phase(reach,.04,.4),dip=phase(reach,.39,.59),go=phase(reach,.58,.92);
  const back=phase(pull,0,.33),rise=phase(pull,.31,.49),hold=phase(pull,.48,1);
  const slide=phase(pull,.65,.97);
  let head=V(V(V([282,63,69],center,enter),behind,dip),entry,go);
  head=V(V(V(head,behind,back),center,rise),raised,hold);
  head[0]+=46*Math.sin(pi*hold);
  const dir=V(V([1,-.09,.05],axis,enter),straight,hold);
  head[2]-=12*Math.sin(back*pi);
  const P=basis(head,dir);
  const roll=pi*phase(reach,.64,.93)*(1-phase(slide,.59,1));
  const looseArc=catchArc.map((p,j)=>V([108,52,-58],[156,68,-39],j/12));
  const grip=phase(reach,.78,.98);
  const arc=n<2?blend(looseArc,catchArc,grip):bight(P,slide);
  const first=arc[0],last=arc[12];
  const leadBase=[169,75,-31];
  const landing=phase(pull,.28,.53);
  const fore=V(pressure,first,.75);
  const feedGuide=blend([V(pressure,first,.24),V(pressure,first,.44),V(pressure,first,.61),fore],seat,landing);
  const flex=Math.sin(hold*pi);
  feedGuide[3][2]-=14*flex;
  feedGuide[3][1]+=12*flex;
  const slack=V(pressure,[82,40,-41],landing);
  const toCircle=blend([V(last,leadBase,.5),leadBase,[192,82,-21]],anchor,landing);
  toCircle.forEach(p=>p[1]+=21*Math.sin(pi*landing));
  toCircle[0][2]+=20*flex;
  toCircle[0][1]+=17*flex;
  toCircle[1][0]-=19*flex;
  toCircle[2][0]-=14*flex;
  const cinchSeat=blend(feedGuide,[[145,71,-16],[183,95,-7],[191,94,7],[194,78,14]],cinch);
  const cinchLeg=blend(toCircle,[[205,74,37],[207,87,34],[210,92,26]],cinch);
  cinchSeat[0][2]-=19*gather;cinchSeat[1][2]-=16*gather;
  cinchSeat[1][1]+=25*gather;
  cinchSeat[1][0]+=4*gather;cinchSeat[1][1]+=6*gather;
  show(head,dir,roll,[...feed,slack,...cinchSeat,...arc,...cinchLeg,core[0]]);
}

  const rose='#dc507d',berry='#b52f60',mint='#82c2ba',teal='#008371',pale='#a3d5cc',prior='#e493ab';
  // The working row runs along X. The near strand of each top V faces +Z.
  function pose3d(step,t,key,c,m){
    const a=step.prev,b=step.state;
    const ring=c==='ring',space=c==='space',back=key.endsWith('blo')||c==='chain',front=key==='dec';
    const phase=m.phase,ins=m.insert,exit=m.pull&&a.through.length;
    const target=ins?b.target:a.target,second=front&&a.through.length&&ins;
    const both=!(front||back||ring||space);
    const focus=front?[target,126,13]:back?[target,129,-11]:both?[target,141,0]:[target,147,0];
    const slope=front?[1,.03,.26]:back?[1,-.02,1.87]:ring||space?[1,.57,1.08]:[1,.27,2.65];
    const loaded=x=>minus([x,focus[1],focus[2]],scale(slope,front?47:both?28:back?35:53));
    const near=front?(second?[target+16,151,30]:[target+8,159,40]):back?[target+3,129,2]:both?[target+14,145,36]:[target+4,163,36];
    const base=[m.p[0],m.p[1],29],rest=[1,Math.tan(m.p[2]*pi/180),.064];
    let tip=base,dir=rest,engaged=0;
    if(ins){
      const from=second?loaded(a.target):[m.startX,m.startY,29];
      const entry=phase(0,.39),push=phase(.36,1);
      tip=blend(blend(from,near,entry),loaded(target),push);
      const tilt=second?[1,-.28,.08]:[1,-.18,.13];
      dir=blend(blend(second?slope:[1,m.startSlope,.064],tilt,entry),slope,push);
      engaged=push;
    }else if(exit){
      // Retrace the opening first. In a slip stitch continue through the
      // remaining loop on the shaft before returning to the ready pose.
      const retreat=phase(.02,key==='slst'?.42:.56),rise=phase(key==='slst'?.38:.53,key==='slst'?.63:.87);
      const out=front?[212,161,39]:back?[target+3,129,2]:both?[target+15,145,39]:[target+9,161,39];
      tip=blend(blend(loaded(target),out,retreat),base,rise);
      dir=blend(blend(slope,[1,-.15,.1],retreat),rest,rise);
      engaged=1-retreat;
    }else if(a.through.length){
      const rock=Math.sin(pi*t);
      tip=add(loaded(target),[-5*rock,4*rock,-4*rock]);
      dir=add(slope,[0,-.04*rock,.035*rock]);engaged=1;
    }
    // Rotate the groove toward the viewer for the draw, then let the loop
    // ride onto the shaft before returning the hook to its resting angle.
    const capture=m.pull?pi*(1-.83*phase(.02,.26)+.83*phase(exit&&key!=='slst'?.48:.64,.84)):
      step.type==='wrap'?pi*phase(.03,.56):m.roll*pi;
    const roll=m.pull||step.type==='wrap'?capture*(1-phase(.84,1)):capture;
    const ax=frame(tip,dir),tool=frame(tip,dir,roll);
    const seats=m.seats.map(s=>{
      let pos=s.x-m.p[0];
      if(!s.lead){
        const held=front?(a.through.length===2||second?146:86):both?112:108;
        let slot=held+24*s.old;
        if(second)slot=mix(86,146,engaged);
        if(second||a.through.length&&b.through.length)pos=slot;
        else if(ins||exit)pos=mix(pos,slot,engaged);
      }else pos=mix(18,52,s.slide);
      if(!s.lead&&m.pull&&!b.loops.includes(s.l)){
        // Leave the old loop on the shaft until the groove, lip and nose
        // have passed it. Give the incoming bight space inside that loop.
        const passed=phase(.65,.80),gap=key==='slst'?mix(both?112:108,-11,phase(.37,.68)):Math.min(pos,s.x-m.sweep);
        const released=ease((-gap-3)/17);
        const off=Math.max(passed, released*(.92+.08*phase(.53,.68)));
        const open=ease((43-gap)/18)*(1-off);
        return {...s,pos:gap,off,open};
      }
      return {...s,pos};
    });
    return {tip,dir,roll,ax,tool,seats,catchAxis:frame(tip,dir,capture),ring,space,back,front,engaged,focus,phase,target};
  }
  function cloth3d(g,step,key,c,m,h){
    const {prev:a,state:b}=step;
    const {phase,front,back,ring,space}=h;
    const chain=key==='ch',foundation=c==='chain';
    const tube=(pts,shade=mint,r=4.5)=>g.tube(pts,r,shade);
    const growthAt=key==='hdc'||key==='hdcblo'||key==='sc2tog'?.24:key==='slst'?.53:.34;
    const growing=step.type==='finish'?phase(growthAt,.66):0;
    const offset=front||back?-23:0;
    const priorTop=ring?[260,113,17]:space?[266,107,18]:key==='slst'?[262,133,11]:[260,key==='tr'?90:key==='dc'?98:111,13+offset];
    const origin=chain?[200,123,7]:[priorTop[0],priorTop[1]-10,priorTop[2]+3];
    const topV=(x,y,z,w,shade)=>tube([[x-w,y+3,z],[x-9,y-4,z-9],[x+9,y-4,z-8],[x+w,y+1,z],[x+9,y+4,z+8],[x-11,y+5,z+9],[x-w,y+3,z]],shade,4.25);
    const link=(x,y,z,shade,k=1)=>tube([[x-8*k,y-14*k,z-5],[x-12*k,y+2*k,z+1],[x,y+16*k,z+4],[x+11*k,y+2*k,z-2],[x+7*k,y-13*k,z+6],[x,y-15*k,z+3],[x-8*k,y-14*k,z-5]],shade,4.5);
    if(chain){
      [143,171,199].forEach((y,i)=>link(200,y,i%2?2:6,mint));
      if(growing>.04)link(200,126-14*growing,10,berry,growing);
      return {origin};
    }
    function row(x){
      tube([[x-17,144,-6],[x-22,161,-10],[x-8,183,-10],[x,197,1],[x+9,179,10],[x+15,154,12],[x+18,143,4]],pale,5.2);
      tube([[x-19,179,-9],[x-13,168,8],[x+8,168,14],[x+20,145,-7]],mint,4.6);
      topV(x,191,0,30,pale);
    }
    if(ring){
      const curve=[[286,162,6],[267,187,14],[207,197,14],[142,190,10],[113,166,0],[132,142,-5],[200,124,-9],[258,133,-3],[286,162,6]];
      tube(curve,mint);
      tube([[55,179,19],[90,170,17],[132,150,7],[200,134,2],[255,142,5],[284,165,9]],teal);
    }else if(space){
      for(const x of [80,132,268,320]){row(x);topV(x,143,0,27,mint)}
      topV(174,129,-1,26,teal);topV(226,129,1,26,teal);
      tube([[132,188,0],[169,200,2],[231,200,0],[268,188,-1]],pale);
    }else{
      for(const x of [80,140,200,260,320]){
        if(!foundation)row(x);
        const caught=a.through.includes(x),next=b.through.includes(x);
        const u=caught&&next?1:next?phase(.09,.48):caught?1-phase(.47,.74):0;
        const gather=front&&(x===140||x===200)?(step.type==='lift'?phase(.52,.91):a.loops.some(l=>l.kind==='pickup'||l.kind==='done')?1:0):0;
        const pair=front&&(x===140||x===200)?(a.through.length===2?1:b.through.length===2?phase(.32,.91):0):0;
        const highlighted=x===b.target||caught||next||gather;
        for(const side of [-1,1]){
          const selected=(front?side>0:back?side<0:true),z=side*13;
          const shade=highlighted&&selected?teal:mint;
          const move=selected?u:0;
          const y=mix(side<0?131:back?149:139,front?133:back?112:side<0?120:124,move);
          const cx=mix(x+side*4*move,x===140?162:178,side>0?Math.max(gather,.78*pair):0);
          const scoop=front&&side>0?move*(1-gather):0;
          const lift=h.ax.point((cx-h.tip[0])/h.ax.x[0],-11,0);
          const middle=mix(mix(y,138,side>0?gather:0),Math.min(132,lift[1]),scoop);
          const depth=mix(z,Math.max(11,lift[2]),scoop);
          tube([[x-30,150,0],[x-21,146-8*move,z*.66],[cx-7,middle,depth],[cx+7,middle,depth],[x+21,146-8*move,z*.66],[x+30,150,0]],shade,4.5);
        }
      }
    }
    function post(x,y,feet,n,shade,f=1,cap=true){
      const tilt=x===260?offset:0;
      const fy=back&&x!==260?134:front?151:153;
      const ty=mix(fy,y,f);
      for(const fx of feet){
        const cx=mix(fx,x,f);
        const z=back?-6:front?20:2;
        tube([[cx-10,ty,12+tilt],[mix(cx,fx,.52)-10,mix(ty,fy,.5),z-17+.5*tilt],[fx-6,fy-1,z-17],[fx,fy+4,z],[fx+7,fy,z+17],[mix(cx,fx,.52)+12,mix(ty,fy,.55),z+21+.5*tilt],[cx+10,ty,15+tilt]],shade,4.6);
      }
      for(let j=0;j<n;j++){
        const ht=mix(ty,fy,(j+.65)/(n+.57));
        const root=feet.reduce((sum,p)=>sum+p,0)/feet.length;
        const mx=mix(x,root,(j+.7)/(n+.65));
        tube([[mx-12,ht+3,4+tilt],[mx-12,ht+6,17+tilt],[mx,ht,27+tilt],[mx+13,ht-5,18+tilt],[mx+12,ht-6,5+tilt]],shade,4.3);
      }
      if(cap)topV(x,ty,13+tilt,22*f,shade);
    }
    if(ring||foundation||space){
      link(priorTop[0],priorTop[1]+14,priorTop[2],prior);
    }else if(key!=='slst')post(priorTop[0],priorTop[1],[260],key==='tr'?3:key==='dc'?2:1,prior);
    else topV(260,135,13,17,prior);
    if(!a.posts.length&&(b.partial||a.partial)&&(!b.posts.length||growing<1)){
      const p=mix(a.partial||0,b.partial||0,growing);
      if(p>.05)post(200,144-21*p,[200],Math.ceil(p),berry,Math.min(1,p),false);
    }
    b.posts.forEach((rec,i)=>{
      const u=i<a.posts.length?1:growing;
      if(u<.025)return;
      const start=i?b.posts[i-1]:null;
      const from=start?[start.x-15,start.top,12]:origin;
      const to=blend(from,[rec.x+10,rec.top,14],u);
      tube([from,add(blend(from,to,.5),[0,5,4]),to],berry,4.3);
      if(key==='slst'){topV(mix(from[0],200,u),133,13,18*u,rose);return}
      const feet=key==='inc'?[i?192:208]:front?[170]:key==='sc2tog'?[140,200]:[rec.base];
      post(rec.x,rec.top,feet,rec.links,berry,u);
    });
    return {origin};
  }


  function active3d(g,step,key,c,m,h,cloth){
    const {prev:a,state:b,type}=step;
    const {ax,tool,seats,phase,ring,space,front,back}=h;
    const p=cloth.origin;
    function gate(l){
      if(l.kind==='pickup'){
        const x=front?170:key==='inc'?(a.posts.length?192:208):l.x;
        if(front)return [x,151,21];
        if(back)return [x,131,-9];
        return [x,153,0];
      }
      if(l.kind==='partial'||l.kind==='done')return [l.x,l.y,key==='ch'?10:14];
      return null;
    }
    const old=seats.filter(s=>!s.lead);
    const first=old[0],last=seats.at(-1);
    const base=gate(first.l)||p;
    const points=[[-78,25,-60],[23,24,-51]];
    const up=frame(h.tip,h.dir,pi);
    function arc(s){
      const curve=[];
      for(let i=0;i<=12;i++){
        const u=i/12,alpha=.68+(2*pi-1.36)*u;
        const v=s.off?Math.sin(pi*s.off):0;
        const r=11.65+v*3+(s.open||0)*9;
        const running=ax.point(s.pos+(u-.5)*13,Math.cos(alpha)*r,Math.sin(alpha)*r);
        if(s.lead){
          // In the groove the working yarn crosses the hook from the far
          // side to the near side. Slide it up the throat as the loop grows.
          const theta=2*u-1;
          // Feed the far leg over the bowl, bending the near leg downward
          // around the throat as it joins the loops already on the shaft.
          const guide=m.pull?h.catchAxis:up;
          const path=guide.point(18+theta*(1.2+7*theta*theta),
            5.4+(theta<0?6:-11)*theta*theta,theta*(13.6-1.2*theta*theta));
          const toward=blend(path,running,s.slide);
          curve.push(toward);
        }else if(s.off){
          const dest=gate(seats[0].l)||p;
          const falling=[dest[0]+(u-.5)*22,dest[1]+4+s.old*3,14+8*Math.cos(u*pi)];
          curve.push(blend(running,falling,s.off));
        }else curve.push(running);
      }
      return curve;
    }
    const approach=(q,captured=0)=>add(q,[-56,-31,13+14*captured]);
    // Form a catch from the strand that is already there. A pulled-up
    // loop is fed from behind the fabric, a wrap directly from the ball.
    const feed=first.l.kind==='pickup';
    const start=feed?add(gate(first.l),[-10,-17,-20]):arc(first)[0];
    const loose=feed?points.at(-1):approach(start);
    for(let j=0;j<seats.length;j++){
      const s=seats[j];
      if(s.off===1||s.lead&&!s.wound)continue;
      let via=gate(s.l),how=s.off?1-ease((s.off-.25)/.64):1;
      const slip=s.lead&&m.pull&&key==='slst';
      let pickup=s.l.kind==='pickup'||slip;
      if(s.lead&&m.pull){
        how=type==='lift'?phase(.16,.46):slip?phase(.1,.33):first.off;
        if(type==='finish'&&via){
          const root=key==='slst'?[200,151,5]:base;
          via=blend(root,via,slip?phase(.61,.92):ease((m.travel-.45)/.55));
        }
      }
      let section=arc(s);
      const winding=s.lead&&s.wound<1;
      if(winding){
        // Move the working strand up the far side, over the crown and
        // into the bowl. Do not interpolate across the hook axis.
        section=section.map((q,i)=>{
          const f=i/12,w=s.wound;
          const from=blend(loose,start,.77*f);
          const high=ax.point(12+14*f,-18-4*(1-f),-15-7*f);
          return blend(blend(from,high,ease(w/.49)),q,ease((w-.26)/.74));
        });
      }
      const head=section[0],end=section.at(-1);
      const turn=slip?how*(1-phase(.53,.78)):how;
      if(via&&pickup&&turn>0){
        const [x,y,z]=via;
        const v=pickup?(back?9:13):8;
        const leg=[[x-10,y-17,z-v-7],[x-7,y,z-v],[x-7,y+1,z+v]];
        leg.forEach((d,i)=>points.push(blend(i===0?approach(head,s.lead?1-s.slide:0):head,d,turn)));
        points.push(blend(head,blend([x-7,y,z+v],head,.58),turn));
      }else if(j===0||j===1&&seats[0].lead&&!seats[0].wound){
        const entry=approach(head,s.lead?1-s.slide:0);
        points.push(winding?blend(loose,entry,s.wound):entry);
      }else{
        const avg=blend(points.at(-1),head,.52);
        const d=minus(avg,h.tip),l=dot(d,ax.x);
        const around=ax.point(l,Math.max(12,dot(d,ax.y)+4),0);
        points.push(j===1&&seats[0].lead?blend(avg,around,seats[0].wound):around);
      }
      points.push(...section);
      if(via&&how>0){
        const [x,y,z]=via;
        const v=pickup?(back?9:13):8;
        points.push(blend(end,[x+7,y+2,z+v],how));
        if(pickup&&s!==last&&turn>0)points.push(blend(end,[x+7,y+4,z-v],turn));
      }else if(s===last){
        points.push(add(blend(end,p,.52),[3,-7,12]),add(p,[3,-4,10]),p);
      }
    }
    g.tube(points,4.55,rose,'yarn',true);
    g.hook(h.tip,h.dir,h.roll);
  }
  function createGeometry(g,step,t,key,context,m){
    g.clear();
    if(step.type==='ring'){
      const parts=[];
      ring3d({tube:(...args)=>parts.push(args),hook:(...args)=>g.hook(...args)},step,t,key==='magic');
      for(const [i,args] of parts.entries())g.tube(...args,'yarn',i===parts.length-1);
      // Before insertion, centre close-ups on the yarn crossing itself.
      const stage=step.state.stage;
      if(stage<2&&g.focus)g.focus=blend([185,83,-4],g.focus,stage===0?0:ease((t-.12)/.39));
    }
    else{
      const h=pose3d(step,t,key,context,m);
      g.guard(h.tip,h.tool);
      const cloth=cloth3d(g,step,key,context,m,h);
      active3d(g,step,key,context,m,h,cloth);
    }
  }


  // Reproject the current mesh during inspection. Camera movement does not
  // advance the lesson or restart a step.
  window.createLoopOrbit=function(canvas,onInspect,onChange,onFailure){
    const home=()=>({yaw:-.23,pitch:.34,zoom:1,dx:0,dy:0});
    const presets={front:[0,0],top:[0,pi/2],side:[pi/2,.05],back:[pi,0]};
    let cam=home(),name='home',left=false,disposed=false,ready=false,drawFrame=0;
    let gpu;
    try{gpu=hardware3d(canvas)}catch{
      const replacement=canvas.cloneNode(false);
      canvas.replaceWith(replacement);canvas=replacement;
    }
    const renderer=gpu||software3d(canvas),g=model3d(!gpu);
    const active=new Map(),release=[];
    function listen(event,fn,options){
      canvas.addEventListener(event,fn,options);
      release.push(()=>canvas.removeEventListener(event,fn,options));
    }
    function draw(dirty=false){
      if(!ready||disposed)return;
      const w=canvas.clientWidth||360,h=canvas.clientHeight||220;
      const resolution=Math.min(window.devicePixelRatio||1,gpu?2.5:1.8,(gpu?1440:790)/w);
      const W=Math.max(1,Math.round(w*resolution)),H=Math.max(1,Math.round(h*resolution));
      if(W!==canvas.width||H!==canvas.height){canvas.width=W;canvas.height=H}
      cam.target=cam.tracking?g.focus:null;
      renderer.draw(g.data,g.indices,camera3d(W,H,cam,left),dirty);
    }
    function repaint(){
      if(disposed||drawFrame)return;
      drawFrame=requestAnimationFrame(()=>{drawFrame=0;try{draw()}catch{onFailure()}});
    }
    function change(){
      cam.pitch=Math.min(pi/2,Math.max(-pi/2,cam.pitch));
      for(const k of ['dx','dy'])cam[k]=Math.max(-cam.zoom*.55,Math.min(cam.zoom*.55,cam[k]));
      onChange(name,cam.zoom,!!cam.tracking);
      repaint();
    }
    function preset(value){
      if(value==='home'){cam=home()}
      else if(presets[value]){
        [cam.yaw,cam.pitch]=presets[value];cam.dx=cam.dy=0;
      }else return;
      name=value;change();
    }
    function zoomBy(factor,x=0,y=0){
      const next=Math.max(.7,Math.min(4,cam.zoom*factor)),k=next/cam.zoom;
      cam.dx=x-(x-cam.dx)*k;cam.dy=y-(y-cam.dy)*k;
      cam.zoom=next;change();
    }
    function turn(dx,dy){cam.yaw+=dx;cam.pitch+=dy;name='';change()}
    function coords(e){
      const rect=canvas.getBoundingClientRect();
      return [e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2];
    }
    function pair(){
      const [a,b]=active.values();
      return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))];
    }
    listen('pointerdown',e=>{
      if(e.button!==0||active.size>=2)return;
      canvas.setPointerCapture(e.pointerId);active.set(e.pointerId,coords(e));
      canvas.classList.add('lt-grab');onInspect();
    });
    listen('pointermove',e=>{
      if(!active.has(e.pointerId))return;
      const before=active.size===2?pair():active.get(e.pointerId);
      active.set(e.pointerId,coords(e));
      const after=active.size===2?pair():active.get(e.pointerId);
      const w=canvas.clientWidth,h=canvas.clientHeight;
      const x=after[0]-before[0],y=after[1]-before[1];
      if(active.size===2||e.shiftKey){
        cam.dx+=x/w;cam.dy+=y/h;
        zoomBy(active.size===2?after[2]/before[2]:1,after[0]/w,after[1]/h);
      }else turn(x*pi/w,y*pi/h);
    });
    function stop(e){active.delete(e.pointerId);if(!active.size)canvas.classList.remove('lt-grab')}
    for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(event,stop);
    listen('wheel',e=>{
      e.preventDefault();
      onInspect();
      const [x,y]=coords(e);
      zoomBy(Math.exp(-e.deltaY*(e.deltaMode ? .046 : .002)),x/canvas.clientWidth,y/canvas.clientHeight);
    },{passive:false});
    listen('keydown',e=>{
      const delta=e.shiftKey ? .06 : pi/12;
      const deltaMap={ArrowLeft:[-delta,0],ArrowRight:[delta,0],ArrowUp:[0,delta],ArrowDown:[0,-delta]};
      if(!Object.hasOwn(deltaMap,e.key)&&!['+','=','-','Home','0'].includes(e.key))return;
      onInspect();e.preventDefault();
      if(Object.hasOwn(deltaMap,e.key))turn(...deltaMap[e.key]);
      else if(e.key==='Home'||e.key==='0')preset('home');
      else zoomBy(e.key==='-' ? .8 : 1.25);
    });
    listen('webglcontextlost',onFailure);
    const resize=typeof ResizeObserver!=='undefined'?new ResizeObserver(repaint):null;
    resize?.observe(canvas);
    onChange(name,cam.zoom,!!cam.tracking);
    return {
      set(step,t,key,context,m,mirror){
        left=mirror;
        createGeometry(g,step,t,key,context,m);
        ready=true;draw(true);
      },
      hand(value){if(value!==left){left=value;repaint()}},
      preset,zoomBy,
      follow(){
        cam.tracking=!cam.tracking;cam.dx=cam.dy=0;
        cam.zoom=cam.tracking?2.15:1;change();
      },
      dispose(){
        disposed=true;cancelAnimationFrame(drawFrame);
        resize?.disconnect();active.clear();release.forEach(fn=>fn());renderer.dispose();
      }
    };
  };

})();
