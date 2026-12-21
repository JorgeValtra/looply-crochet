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
    function clearance(q,r,refine=true,relax=false,smooth=refine){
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
          if(x>stop)x=mix(x,stop,smooth?ease((5.68+pad-rho)/3.6)*ease((2-x)/2.8):+(rho<8.7));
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
          const L=mag(u),R=mag(v),cosine=dot(u,v)/(L*R||1);
          if(cosine>.65||L+R>2.25*r||!safe(a,c))continue;
          const w=ease((.65-cosine)/.75)*ease((2.25*r-L-R)/(.55*r));
          if(w<1||mag(minus(c,a))>5.5){
            points[i]=project(blend(b,blend(a,c,.5),w));continue
          }
          points.splice(i,1);i=Math.max(0,i-2);
        }
      }
      if(relax)for(let i=0;i+1<points.length;i++){
        const a=points[i],b=points[i+1],m=blend(a,b,.5),m1=project(m);
        if(m1===m)continue;
        const d=minus(m1,m),f=.98/Math.sqrt(1+dot(d,d)/4);
        points[i]=project(add(a,scale(d,f)));points[i+1]=project(add(b,scale(d,f)));
      }

      // Ease the ends of each span away from the same support planes
      // used in safe() before falling back to subdivision.
      function support(a,b){
        const lo=Math.min(a[0],b[0]),hi=Math.max(a[0],b[0]),stop=skin+.19;
        if(hi< -stop||lo>400+stop)return;
        const mx=(a[0]+b[0])*.5,my=(a[1]+b[1])*.5,mz=(a[2]+b[2])*.5;
        if(my*my+mz*mz>595)return;
        for(const [l,h,cy,rad] of solids){
          const axial=Math.max(l-hi,lo-h);
          if(axial>stop)continue;
          const y=my-cy,rho=Math.hypot(y,mz);
          if(rho<.001)continue;
          const pa=((a[1]-cy)*y+a[2]*mz)/rho-rad,pb=((b[1]-cy)*y+b[2]*mz)/rho-rad;
          if(Math.min(pa,pb)>stop)continue;
          const dx=mx<l?mx-l:mx>h?mx-h:0,dr=Math.max(0,rho-rad),d=Math.hypot(dx,dr);
          if(d<.001)continue;
          const cap=dx>0?h:l;
          const nx=dx/d,ny=dr*y/(rho*d),nz=dr*mz/(rho*d);
          const w=ease((stop-axial)/.19)*ease((stop-Math.min(pa,pb))/.19);
          const push=(v,p)=>{
            const deficit=stop-((v[0]-cap)*nx+p*dr/d);
            if(deficit<=0)return;
            const amount=deficit*w/Math.sqrt(1+deficit*deficit/2.25);
            v[0]+=nx*amount;v[1]+=ny*amount;v[2]+=nz*amount;
          };
          push(a,pa);push(b,pb);
        }
      }
      if(relax){
        for(let i=0;i+1<points.length;i++)support(points[i],points[i+1]);
        for(let i=0;i<points.length;i++)points[i]=project(points[i]);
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
        if(s.arc[j]-s.arc[i+1]<(s.dynamic?9:10.3)&&(!final||nearBend(s,i,j)))return;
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
      const target=(s.r+h.r)*(s.core ? .56 : 1.056);
      if(dist>=target)return;
      if(final){
        // Compress both strands only as far as needed for shared contact.
        const f=clamp((dist-.002)/target);
        s.limits[i]=Math.min(s.limits[i],f);s.limits[i+1]=Math.min(s.limits[i+1],f);
        h.limits[j]=Math.min(h.limits[j],f);h.limits[j+1]=Math.min(h.limits[j+1],f);
        return;
      }
      if(dist<.001&&!s.dynamic){
        x=uy*vz-uz*vy;y=uz*vx-ux*vz;z=ux*vy-uy*vx;
        if(x*x+y*y+z*z<.001){x=0;y=0;z=1}
      }
      const weight=s.dynamic&&same?ease((s.arc[j]-s.arc[i+1]-9)/2.6):1;
      const k=weight*(target-dist)/(s.inv+h.inv)*(s.dynamic ? .48/Math.max(1.55,dist) : .66/Math.sqrt(x*x+y*y+z*z));
      const apply=(p,w)=>{if(s.dynamic)p=p.correction;p[0]+=x*k*w;p[1]+=y*k*w;p[2]+=z*k*w};
      apply(a,(1-t)*s.inv);apply(b,t*s.inv);
      apply(c,(l-1)*h.inv);apply(d,-l*h.inv);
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
    // Keep both caps of each closed guide seated together. Pull the joined
    // end of the working yarn toward the adjacent cloth before projection.
    function seatEnds(threads){
      const close=(s,i,p,d,w)=>{
        const a=s.q[i],n=i?i-1:1;
        const dist=mag(minus(a,p));
        if(dist<=d)return;
        const f=(dist-d)/dist*w;
        for(let k=0;k<3;k++){
          const delta=(p[k]-a[k])*f;
          a[k]+=delta;s.q[n][k]+=delta*.32;
        }
      };
      for(const s of threads){
        const end=s.q.length-1;
        if(s.closed){
          const start=s.q[0].slice();
          close(s,0,s.q[end],s.r*2.02,.49);
          close(s,end,start,s.r*2.02,.49);
        }
        if(s.live){
          const a=s.q[end];
          let best=Infinity,target,d;
          const candidates=s.dynamic?[]:null;
          for(const other of threads){
            if(other===s)continue;
            for(let i=1;i<other.q.length;i++){
              const x=other.q[i-1],y=other.q[i];
              if(Math.abs(x[0]-a[0])>best+16)continue;
              const edge=minus(y,x),f=clamp(dot(minus(a,x),edge)/(dot(edge,edge)||1));
              const p=blend(x,y,f),dist=mag(minus(p,a));
              if(candidates&&dist<best+2.5)candidates.push({p,dist,rad:other.r});
              if(dist<best){best=dist;target=p;d=1.004*(s.r+other.r)}
            }
          }
          // Share the tether as the nearest point rolls from one stitch
          // to the next. A hard nearest-neighbour jump flicks the end.
          if(target&&candidates){
            let total=0;target=[0,0,0];d=0;
            for(const {p,dist,rad} of candidates){
              const w=ease(1-(dist-best)/2.5);
              total+=w;d+=w*1.004*(s.r+rad);target=add(target,scale(p,w));
            }
            d/=total;target=scale(target,1/total);
          }
          if(target)close(s,end,target,d,.99);
        }
      }
    }

    // Advect material along each strand between equilibrium poses. A yarn
    // over feeds extra length from the ball. Match in order along the curve
    // so it cannot steal points from the next loop as its length changes.
    function match(a,b){
      const m=a.length,n=b.length,walk=[];
      if(m===n&&a.every((p,i)=>mag(minus(p,b[i]))<3.2))return a.map((v,i)=>[i,i]);
      const trace=new Uint8Array(m*n),cost=new Float64Array(m*n);
      const extra=15;
      for(let i=0;i<m;i++){
        const j0=Math.max(0,i+Math.min(0,n-m)-extra),j1=Math.min(n-1,i+Math.max(0,n-m)+extra);
        for(let j=j0;j<=j1;j++){
          const k=i*n+j,p=a[i],q=b[j],x=p[0]-q[0],y=p[1]-q[1],z=p[2]-q[2];
          let v=i&&j?cost[k-n-1]:k?Infinity:0,dir=0;
          if(i&&j-i<Math.max(0,n-m)+extra&&cost[k-n]+12<v){v=cost[k-n]+12;dir=1}
          if(j>j0&&cost[k-1]+12<v){v=cost[k-1]+12;dir=2}
          trace[k]=dir;cost[k]=v+x*x+y*y+z*z;
        }
      }
      let i=m-1,j=n-1;
      while(i>=0&&j>=0){
        walk.push([i,j]);const dir=trace[i*n+j];
        if(dir!==2)i--;
        if(dir!==1)j--;
      }
      return walk.reverse();
    }
    function interpolate(s,h,walk,f){
      const p=[],arc=[];
      let d=0;
      for(const [i,j] of walk){
        const v=blend(s.q[i],h.q[j],f);
        if(p.length){
          const dx=mag(minus(p.at(-1),v));if(dx<1e-5)continue;
          d+=dx;
        }
        p.push(v);arc.push(d);
      }
      const q=[];
      // Draw new material from the supply end, retaining the sampling
      // phase on the held end. This keeps the twist still at the join.
      const size=s.live?3.8:4.6;
      if(s.live){p.reverse();arc.reverse();for(let i=0;i<arc.length;i++)arc[i]=d-arc[i]}
      let k=1;
      const slots=s.fixed||Math.max(2,Math.ceil((d-1.65)/size));
      const residual=d-slots*size;
      for(let i=0;i<slots;i++){
        const w=ease(1-(slots-i)/Math.min(slots,s.live?10:15)),u=s.fixed?d*i/slots:i*size+residual*w;
        while(k<arc.length-1&&arc[k]<u)k++;
        q.push(blend(p[k-1],p[k],(u-arc[k-1])/(arc[k]-arc[k-1])));
      }
      if(q.length<2){q.length=0;q.push(p[0],blend(p[0],p.at(-1),.5))}
      q.push(p.at(-1));if(s.live)q.reverse();
      const result=strand(q,s.r);
      result.goal=q.map(v=>v.slice());result.rest=s.fixed?d/slots:size;
      result.hex=typeof s.hex==='string'?s.hex:{...s.hex,tail:mix(s.hex.tail,h.hex.tail,f),wrap:mix(s.hex.wrap,h.hex.wrap,f)};result.live=s.live;result.inv=s.inv;result.closed=s.closed;
      return result;
    }


    // Keep the physical line through the previous contact, even when the
    // stitch guide gains or loses points as yarn feeds through the hook.
    // Carry yarn in contact with a rising shaft transversely. Axial motion
    // stays free so the old loop can slide and the nose can exit.
    function carry(q,prev){
      const before=frame(prev.tip,prev.ax.x),after=frame(guard.tip,guard.ax.x);
      for(let i=0;i<q.length;i++){
        const p=q[i],a=minus(p,prev.tip),b=minus(p,guard.tip);
        const x=dot(a,before.x),u=dot(b,after.x);
        if(x<0||u<0)continue;
        const y=dot(a,before.y),z=dot(a,before.z),radius=Math.hypot(y,z);
        if(radius>28)continue;
        const weight=ease(Math.min(x,u)/14)*ease((28-radius)/15);
        q[i]=blend(p,after.point(u,y,z),weight);
      }
    }
    function advance(sections,prior,prev,speed,feed){
      const list=sections.map(a=>guide(...a)).filter(Boolean);
      const threads=list.map((s,k)=>{
        const old=prior[k],v=old.q;
        const size=s.live?3.85:4.8;
        const q=[];
        let distance=0;
        for(let i=1;i<v.length;i++)distance+=mag(minus(v[i],v[i-1]));
        const spacing=size*Math.max(.95,Math.min(1.075,distance/(s.rest*(s.q.length-1))));
        let gap=0;
        for(let i=0;i<v.length-1;i++){
          const a=v[i],b=v[i+1],len=mag(minus(b,a));
          while(gap<len){q.push(blend(a,b,gap/len));gap+=spacing}
          gap-=len;
        }
        if(gap>spacing*.78&&q.length>2)q.pop();
        q.push(v.at(-1).slice());
        if(prev)carry(q,prev);
        const n=q.length-1,m=s.q.length-1;
        const index=new Float64Array(q.length),count=new Float64Array(q.length);
        for(const [i,j] of match(q,s.q)){index[i]+=j;count[i]++}
        for(let i=0;i<=n;i++)index[i]=index[i]/(count[i]||1);
        index[0]=0;index[n]=m;
        for(let k=0;k<2;k++){
          let prior=0;
          for(let j=1;j<n;j++){
            const x=index[j];index[j]=(prior+x*2+index[j+1])*.25;prior=x;
          }
        }
        const goal=q.map((p,j)=>{
          const u=mix(index[j],m*j/n,feed),i=Math.min(m-1,Math.floor(u));
          return blend(s.q[i],s.q[i+1],u-i);
        });
        const line=strand(q,s.r);
        return Object.assign(line,{goal,rest:size,moving:true,speed,hex:s.hex,live:s.live,inv:s.inv,closed:s.closed});
      });
      settle(threads,0,16);
      return threads.map(({q,hex,live,r,closed,inv})=>({q,hex,live,r,closed,inv}));
    }
    let bank=null;
    const history=new Map();
    function fillFrames(b,end){
      const {frames,sample,steps}=b;
      while(frames.length<=end){
        const n=frames.length,sections=sample(n/steps);
        const lift=sample.tallLift&&n>steps*.46;
        const feed=sample.secondPickup ? (n>steps*.75 ? .11 : .14) : .055;
        const list=n?advance(sections,frames[n-1],lift?b.hook:null,sample.speed,feed):history.get(sample.start)||equilibrium(sections);
        // Material already in the fabric has a fixed sample count. Retain
        // it through handoffs rather than adding vertices as the V flexes.
        for(let k=0;k<list.length;k++){
          const s=list[k];
          if(!s.live&&!s.fixed)s.fixed=n?frames[n-1][k].fixed:Math.max(3,Math.round(s.arc.at(-1)/4.6));
        }
        b.hook=guard;frames.push(list);
        if(n===steps)history.set(sample.end,list);
      }
    }
    function timeline(id,t,sample,steps){
      const saved=guard;
      if(sample.continuous)steps=62;
      if(!bank||bank.id!==id){
        // A tap on Next mid-animation must land on the same physical pose
        // as playing the step through, even after stepping backward.
        if(bank&&bank.sample.continuous&&bank.sample.end===sample.start){
          fillFrames(bank,bank.steps);
        }
        bank={id,frames:[],tracks:new Map(),sample,steps};
      }
      const {frames,tracks}=bank;
      const value=clamp(t)*steps,index=Math.min(steps-1,Math.floor(value));
      if(sample.continuous)fillFrames(bank,index+1);
      else for(let i=index;i<=index+1;i++)if(!frames[i])frames[i]=equilibrium(sample(i/steps));
      guard=saved;
      const a=frames[index],b=frames[index+1];
      if(!tracks.has(index))tracks.set(index,a.map((s,k)=>match(s.q,b[k].q)));
      const link=tracks.get(index);
      const threads=a.map((s,k)=>interpolate(s,b[k],link[k],value-index));
      settle(threads,7,10);
      return threads;
    }

    // All colour sections use the same rope constraints. Guide points
    // describe how the yarn is held, not where it must end up.
    function guide(input,r,hex,material='yarn',live=false){
      const p=[];
      for(const a of input)if(!p.length||mag(minus(a,p.at(-1)))>.025)p.push(a);
      if(p.length<2||r<.018)return;
      const path=[p[0]],arc=[0];
      let length=0;
      for(let j=0;j<p.length-1;j++){
        const a=p[j-1]||p[j],b=p[j],e=p[j+1],f=p[j+2]||e,d=mag(minus(e,b));
        const left=Math.min(.5,d/(mag(minus(e,a))||1)),right=Math.min(.5,d/(mag(minus(f,b))||1));
        for(let i=1;i<=7;i++){
          const t=i/7,h=t*t*(3-2*t),u=left*t*(1-t)*(1-t),w=right*t*t*(t-1);
          const pt=[0,1,2].map(l=>mix(b[l],e[l],h)+(e[l]-a[l])*u+(f[l]-b[l])*w);
          length+=mag(minus(pt,path.at(-1)));arc.push(length);path.push(pt);
        }
      }
      // Leave room for both rounded ends at a seam.
      const inset=mag(minus(p[0],p.at(-1)))<.04?Math.min(length*.22,r*1.14):0;
      const span=length-2*inset;
      const n=Math.max(2,Math.round(span/(live?3.85:4.8)));
      const q=[];
      for(let i=0,k=1;i<=n;i++){
        const d=inset+span*i/n;
        while(k<arc.length-1&&arc[k]<d)k++;
        q.push(blend(path[k-1],path[k],clamp((d-arc[k-1])/(arc[k]-arc[k-1]||1))));
      }
      const s=strand(q,r);
      s.goal=q.map(v=>v.slice());s.rest=span/n;s.hex=hex;s.live=live;
      s.inv=live?1:.52;s.closed=!!inset;
      return s;
    }
    // Sweep-and-prune over the complete fabric, including the ends of
    // each segment. Rebuild all bounds after every projection.
    function pairs(edges,final){
      const pad=11.5;
      edges.sort((a,b)=>a.x-b.x);
      for(let k=0;k<edges.length;k++){
        const a=edges[k],h=a.X+pad,t=a.y-pad,b=a.Y+pad,n=a.z-pad,f=a.Z+pad;
        for(let j=k+1;j<edges.length;j++){
          const o=edges[j];
          if(o.x>h)break;
          if(o.y>b||o.Y<t||o.z>f||o.Z<n)continue;
          if(a.s===o.s&&a.i>o.i)contact(o,a,final);
          else contact(a,o,final);
        }
      }
    }
    function refit(s){
      const {q,spans,arc}=s;
      let u=0;
      for(let i=0;i<spans.length;i++){
        const a=q[i],b=q[i+1],o=spans[i];
        o.x=Math.min(a[0],b[0]);o.X=Math.max(a[0],b[0]);
        o.y=Math.min(a[1],b[1]);o.Y=Math.max(a[1],b[1]);
        o.z=Math.min(a[2],b[2]);o.Z=Math.max(a[2],b[2]);
        u+=mag(minus(a,b));arc[i+1]=u;
      }
    }
    function tension(s,iter){
      const {q,goal,rest}=s;
      const spring=s.moving?(iter<11?.23:.055):iter<5?.075:.012;
      const bend=s.moving?.13:iter<4?.28:iter<7?.16:.066;
      for(let i=0;i<q.length;i++){
        const p=q[i],a=q[i-1],b=q[i+1],target=goal[i];
        for(let j=0;j<3;j++){
          const stretch=(target[j]-p[j])*spring;p[j]+=s.moving?Math.max(-s.speed,Math.min(s.speed,stretch)):stretch;
          if(a&&b)p[j]+=((a[j]+b[j])*.5-p[j])*bend;
        }
        if(!a)continue;
        const x=p[0]-a[0],y=p[1]-a[1],z=p[2]-a[2],length=Math.sqrt(x*x+y*y+z*z);
        if(length<.0001)continue;
        const restLength=s.dynamic&&(i===1||i===q.length-1)?mag(minus(goal[i],goal[i-1])):rest;
        const change=(length-restLength)/length*.22;
        a[0]+=change*x;a[1]+=change*y;a[2]+=change*z;
        p[0]-=change*x;p[1]-=change*y;p[2]-=change*z;
      }
      if(guard)clearance(q,s.r,false,false,s.dynamic);
      refit(s);
    }
    function settle(threads,first,last){
      const edges=[];
      for(const s of threads)s.dynamic=first>0;
      for(const s of threads)edges.push(...s.spans);
      for(let iter=first;iter<last;iter++){
        for(const s of threads)tension(s,iter);
        // Accumulate simultaneous contact impulses on the moving line.
        // Sorting the broad phase must not determine which side wins.
        if(first)for(const s of threads)for(const p of s.q)p.correction=[0,0,0];
        pairs(edges,false);
        if(first)for(const s of threads)for(const p of s.q){
          const d=p.correction,weight=1/Math.sqrt(1+dot(d,d)/10);
          for(let i=0;i<3;i++)p[i]+=weight*d[i];
        }
        seatEnds(threads);
      }
    }
    function equilibrium(sections){
      const threads=sections.map(a=>guide(...a)).filter(Boolean);
      settle(threads,0,10);
      return threads;
    }
    function solve(sections,id,t,sample,steps){
      const threads=sample?timeline(id,t,sample,steps):equilibrium(sections);
      const edges=[],final=[];
      for(const item of threads){
        const {q,live}=item;
        // Redistribute excess slack at acute folds before projecting the
        // final surface. A rounded join should not collapse to a point.
        for(let i=1;i+1<q.length;i++){
          const a=q[i-1],b=q[i],c=q[i+1],u=minus(b,a),v=minus(c,b);
          const cosine=dot(u,v)/((mag(u)*mag(v))||1);
          const w=live&&i+2===q.length?1:.85*ease((.76-cosine)/.86);
          if(w>0)q[i]=blend(b,blend(a,c,.5),w);
        }
        item.dynamic=false;
        item.core=true;
        refit(item);
        edges.push(...item.spans);
      }
      // Resist crushing the core when several contacts coincide in a fold.
      // Rebuild the spans after projection, then bound the entire outer ply.
      pairs(edges,false);
      edges.length=0;
      for(const item of threads){
        const {q,r,hex,live}=item;
        if(guard)clearance(q,r,true,true);
        for(let i=q.length-1;i>0;i--){
          const a=q[i-1],b=q[i],length=mag(minus(b,a));
          if(length<.006&&q.length>2){q.splice(i,1);continue}
          // Leave ordinary spans intact as a strand straightens. Inserting
          // a new cross-section mid-bend can change its apparent thickness.
          if(length>6.25){
            const count=Math.ceil(length/4.7);
            for(let j=count-1;j>=1;j--)q.splice(i,0,blend(a,b,j/count));
          }
        }
        const s=strand(q,r);
        s.live=live;s.hex=hex;
        bends(s);edges.push(...s.spans);final.push(s);
      }
      pairs(edges,true);
      g.strands=final;
      for(const s of final)g.tube(s.q,s.r,s.hex,'yarn',s.live,s);
    }
    function tube(input,r,hex,material='yarn',live=false,strandData){
      if(!strandData){solve([[input,r,hex,material,live]]);return}
      const q=strandData.q,mat=0,band=typeof hex!=='string';
      let c=color(band?hex.feed:hex);
      strandData.offset=size;
      const stride=sides+1;
      reserve((q.length+4)*stride,(q.length+4)*sides*6);
      let tangent=unit(minus(q[1],q[0]));
      // Parallel transport starts in one smooth basis, including when the
      // yarn tips upright. Switching world axes here flips all the plies.
      const [tx,ty,tz]=tangent;
      const inv=1/Math.max(1e-9,1+tz);
      let n=unit([1-tx*tx*inv,-tx*ty*inv,-tx]),u=0;
      // Texture follows the length paid out from the held end.
      const phase=live?strandData.arc.at(-1)*.94/3:0;
      const first=size/12;
      function section(pos,axial,swell,angle,across=n,h=cross(tangent,n)){
        const start=size/12,base=add(pos,scale(tangent,r*axial));
        const sinCap=Math.sin(angle),cosCap=Math.cos(angle);
        for(let j=0;j<=sides;j++){
          const x=across[0]*cos[j]+h[0]*sin[j],y=across[1]*cos[j]+h[1]*sin[j],z=across[2]*cos[j]+h[2]*sin[j];
          const t=2*pi*j/sides+phase;
          const twist=mat===0?1+.026*Math.cos(3*t-u*.94):1,rad=r*swell*twist;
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
        if(band){
          const d=strandData.arc.at(-1)-u;
          c=d<hex.tail+4
            ?blend(color(hex.green),color(hex.mint),ease(.5+(d-hex.tail)/8))
            :blend(color(hex.mint),color(hex.feed),ease(.5+(d-hex.wrap)/8));
        }

        if(j&&j+1<q.length){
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
      compress(strandData);
    }
    const g={frame,mesh,tube,solve,hook(tip,dir,roll){g.guard(tip,frame(tip,dir,roll));g.focus=add(tip,scale(unit(dir),32));hook3d(g,tip,dir,roll)},guard(tip,ax){guard={tip,ax}},clear(){size=count=0;guard=null;g.strands=null},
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
      const round=d*phase(d,.6,1.6);
      if(round<.01){smooth.push(p);continue}
      smooth.push(V(p,a,round/L),V(p,b,round/R));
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

  // In the overhead summary the first stitch stays anchored to the live
  // loop. Trace one continuous strand around the core, from the visible
  // first stitch through the other five. No stitch is stamped into place.
  if(magic&&n>=4){
    const u=n===5?t:0,R=mix(29,18.5,u),T=R+29,C=[198,133];
    function polar(a,r,z){
      return [C[0]+Math.sin(a)*r,C[1]-Math.cos(a)*r,z+2*Math.sin(a)];
    }
    const spiral=f=>polar(-pi/6-2*pi*f,R+10.5*f,-.8+.8*f);
    const cut=4.7/(2*pi*(R+10.5));
    const inner=Array.from({length:37},(_,j)=>spiral(j/36*(1-cut)));
    const outer=Array.from({length:37},(_,j)=>spiral(1+cut+j/36*(1-cut)));
    const exit=outer[36];
    const top=C[1]-T-13,head=[145,top-21,22];
    g.hook(head,straight,0);
    tube(inner,mint,4.4);
    tube([...outer,[exit[0]-12,exit[1]+8,16],[exit[0]-30,exit[1]+15,29],[109-30*u,exit[1]+37,29],[68-40*u,exit[1]+36,25]],green,4.4);
    const braid=[];
    for(let i=0;i<6;i++){
      const p=(offset,r,z)=>polar(i*pi/3+offset,r,-z);
      // Under the two foundation strands, around the inside of the ring,
      // out across the front, then back along the two edges of the V.
      braid.push(p(-.31,T,-10),p(-.25,T-7,-14),p(-.20,R+8,-14),
        p(-.17,R-6,-12),p(0,mix(10.25,1.2,u),(i%2-.5)*16*u),p(.17,R-6,12),p(.2,R+8,14),
        p(.22,T-2,14),p(.34,T+4,5),p(.24,T+11,-4),p(0,T+5,-5),
        p(-.39,T+13,-12),p(-.493,T+18,2),p(0,T+11,8),p(.509,T+18,14));
      if(i<5)braid.push(p(.525,T+8,6),p(.61,T+3,-5));
      else braid.push(p(.53,T+8,7),p(.58,T-6,12),p(.61,R+8,13),p(.632,R,9.8));
    }
    // Parameterize by length so small bends draw at the same pace as
    // long runs. Preserve a rounded tip as each new section is revealed.
    const lengths=braid.map((p,i)=>i?Math.hypot(...p.map((x,j)=>x-braid[i-1][j])):0);
    let remaining=n===5?Infinity:t*lengths.slice(15).reduce((a,b)=>a+b,0);
    const stitch=braid.slice(0,15);
    for(let i=15;i<braid.length&&remaining>0;i++){
      const d=lengths[i];
      stitch.push(V(braid[i-1],braid[i],Math.min(1,remaining/d)));
      remaining-=d;
    }
    tube(stitch,berry,4.05);
    const P=basis(head,straight);
    tube([[-14,32,-26],[67,18,-21],[146,top-18,-9],[178,top-14,4],
      ...crown(P,53),[197,top-1,32],polar(-.23,T+9,25),polar(-.31,T+2,19.3)]);
    return;
  }
  const wrap=n===0?t:1,reach=n===1?t:n>1?1:0,pull=n===2?t:n>2?1:0;
  const cinch=!magic&&n===3?t:0;
  const loose=[[211,92,-11],[182,89,-6],[149,99,-5],[132,137,-6],
    [147,175,3],[193,190,11],[238,174,15],[257,138,14],[245,108,8]];
  // The circle tips out of the picture plane as it tightens. Its near and
  // far edges end up around the two vertical legs of the knot.
  const snug=[[211,85,16],[199,79,0],[182,79,4],[182,78,22],
    [185,76,37],[195,75,50],[211,75,50],[219,79,38],[217,80,24]];
  const core=blend(loose,snug,cinch);
  const startTail=[[245,108,8],[268,87,15],[310,69,24],[339,79,31],[361,106,29]];
  const crossTail=[[245,108,8],[218,79,8],[173,74,-1],[118,94,10],[61,139,23]];
  const pulledTail=[[217,80,24],[223,68,-2],[150,54,-4],[77,102,20],[23,174,24]];
  const tail=blend(blend(startTail,crossTail,wrap),pulledTail,cinch);
  const gather=Math.sin(cinch*pi);
  tail[1]=tail[1].map((v,i)=>v+gather*[4,-8,0][i]);
  tail[2]=tail[2].map((v,i)=>v+gather*[1,-6,1][i]);
  tail.forEach((p,i)=>{p[2]+=Math.sin(wrap*pi)*i*8;p[1]-=Math.sin(wrap*pi)*i*8});
  // Space the control points around the bend where the tail exits.
  const out=norm(tail[1].map((v,k)=>v-tail[0][k]));
  tail[0]=tail[0].map((v,k)=>v+9.75*out[k]);
  // Keep one strand running from the ball over the hook into the crossed
  // circle. A point at the bottom of the hook bowl is 5.8 units from its
  // centreline. Slide the bight along the widening throat before rolling.
  function bight(P,s,theta=0) {
    const d=18+35*s, spread=phase(d,18,37);
    return Array.from({length:13},(_,i)=>{
      const u=(i-6)/6,a=1.95*u;
      const x=d+mix(2*u+5*u*u*u,6*u,spread);
      const y=mix(-5.8-6*u*u,-11.5*Math.cos(a),spread);
      const z=mix(11.5*u,11.5*Math.sin(a),spread);
      return P(x,y*Math.cos(theta)-z*Math.sin(theta),y*Math.sin(theta)+z*Math.cos(theta));
    });
  }
  const feed=[[-48,32,-49],[52,28,-50]];
  const raised=[145,53,26];
  const entry=[111,62,-50],axis=[1,.76,.77];
  const center=[197,135,42],behind=[176,128,-15];
  // Turn the bight with the tool as the hook rises. Both legs must travel
  // around the same side of the lip, clear of the return strand.
  const turn=-pi*(1-phase(pull,0.53,0.85));
  const catchArc=bight(basis(entry,axis),0,turn);
  const seat=[[164,100,-24],[179,110,-10],[184,110,9],[186,92,21]];
  const anchor=[[214,82,40],[223,103,25],[223,106,2]];
  const pressure=V([70,57,-44],[109,55,-28],phase(pull,.06,.33));

  function show(head,dir,roll,thread) {
    g.hook(head,dir,roll);

    const toward=V(V([2,-4,-8],[9,8,2],phase(pull,.28,.53)),[-1,8,6],cinch);
    const end=norm(toward);
    thread[thread.length-1]=core[0].map((v,k)=>v+9.75*end[k]);
    // Tail, crossed circle and working yarn are one continuous strand.
    // Keep the instructional colors on the same mesh as the knot tightens.
    const cord=curved([...thread,...core,...tail]);
    const length=path=>path.slice(1).reduce((n,p,i)=>n+mag(minus(p,path[i])),0);
    const endLength=length(tail)+5;
    tube(cord,{feed:pink,mint,green,tail:endLength,wrap:endLength+length(core)+9});

  }
  if(magic&&n===3){
    // Keep the first loop threaded over the ring. The yarn-over is formed
    // by the free length leading to the ball, before that first loop.
    const under=phase(t,0,.16),draw=phase(t,.36,.72);
    const clear=phase(t,.64,.86),raise=phase(t,.72,1);
    const head=[145-17*under+104*draw-87*raise,53+4*under-8*draw-10*raise,26];
    const P=basis(head,straight);
    const lead=bight((x,y,z)=>P(x,y,-z),phase(t,.74,.99));
    // The feed already runs below the crossed strands. Pick up its exposed
    // leg and sweep it around the nose, leaving the crossing in place.
    const prep=phase(t,0,.045);
    const exposed=Array.from({length:13},(_,i)=>V(seat[2],seat[3],(.15+i*.055)*prep));
    const sweep=Array.from({length:13},(_,i)=>V([109,43,48],[115,45,8],i/12));
    const around=sweep.map(([x,y,z])=>[x,y+30*(1-phase(t,.093,.151)),z+(13-(z-8)*.3)*(1-phase(t,.09,.125))]);
    const above=Array.from({length:13},(_,i)=>V([118,37,46],[149,39,10],i/12));
    const winding=blend(blend(blend(exposed,around,phase(t,.015,.115)),above,phase(t,.14,.22)),lead,phase(t,.20,.36));
    // The loop still on the shaft opens enough to admit both the hook head
    // and the caught strand. Once the head has gone through, the old loop
    // tips inward around the two legs of the new loop to make a chain.
    const wide=phase(t,.32,.48)*(1-clear);
    const r=11.5+12*wide;
    const old=Array.from({length:13},(_,i)=>{
      const u=(i-6)/6,a=1.95*u;
      const running=[198+6*u,head[1]-r*Math.cos(a),26+r*Math.sin(a)];
      const secure=[201-21*Math.cos(a),70+3*u,32+18*Math.sin(a)];
      return V(running,secure,clear);
    });
    const throat=phase(t,.44,.62),gate=phase(t,.58,.76);
    // Let both sides of the new bight travel through the open loop before
    // seating the chain. Points to its left remain on the supply side.
    const inLeg=V([180,56,38],[195,83,37],gate);
    const outLeg=V([180,65,15],[201,89,24],gate);
    const entering=V(V(seat[2],[142,76,43],under),[158,83,40],throat);
    const through=V(entering,inLeg,throat);
    const returning=V(V(seat[2],seat[3],.88*prep),V([148,78,16],outLeg,throat),under);
    const oldBack=V(seat[3],[202,92,17],clear);
    const oldFront=V(anchor[0],[222,95,43],clear);
    const bridge=V(V(seat[2],seat[3],prep),[183,99,28],under);
    const low=V(V(seat[2],seat[3],prep),[172,96,38],under);
    const takeUp=blend(seat.slice(0,3),[[150,94,-26],[165,110,-8],[167,107,10]],under);
    show(head,straight,pi*under*(1-phase(raise,.60,.94)),
      [...feed,[82,40,-41],...takeUp,entering,through,...winding,returning,low,bridge,oldBack,...old,oldFront,anchor[1],anchor[2],core[0]]);
    return;
  }
  const enter=phase(reach,.04,.4),dip=phase(reach,.39,.59),go=phase(reach,.58,.92);
  const back=phase(pull,0,.33),rise=phase(pull,.31,.49),hold=phase(pull,.48,1);
  const slide=phase(pull,.65,.97);
  let head=V(V(V([282,63,69],center,enter),behind,dip),entry,go);
  head=V(V(V(head,behind,back),center,rise),raised,hold);
  head[0]+=4*Math.sin(pi*hold);
  const dir=V(V([1,-.09,.05],axis,enter),straight,hold);
  head[2]-=12*Math.sin(back*pi);
  const P=basis(head,dir);
  const roll=(pi*(1-phase(slide,.59,1))+turn)*phase(reach,.64,.93);
  const looseArc=catchArc.map((p,j)=>V([92,87,-35],[141,98,-58],j/12));
  const grip=phase(reach,.78,.98);
  const arc=n<2?blend(looseArc,catchArc,grip):bight(P,slide,turn);
  const first=arc[0],last=arc[12];
  const leadBase=[169,75,-31];
  const landing=phase(pull,.28,.53);
  const fore=V(pressure,first,.75);
  const feedGuide=blend([V(pressure,first,.24),V(pressure,first,.44),V(pressure,first,.61),fore],seat,landing);
  const flex=Math.sin(hold*pi);
  feedGuide[3][2]-=14*flex;
  feedGuide[3][1]+=12*flex;
  const flexPull=Math.sin(pi*landing);
  for(let i=0;i<4;i++){feedGuide[i][0]-=(i<2?1:5)*flexPull;feedGuide[i][1]+=11*flexPull;feedGuide[i][2]-=(i<2?9:0)*flexPull}
  const slack=V(pressure,[82,40,-41],landing);
  const toCircle=blend([V(last,leadBase,.5),leadBase,[192,82,-21]],anchor,landing);
  toCircle.forEach((p,i)=>{p[0]+=(i===2?6:18)*flexPull;p[1]+=21*flexPull});
  const reachBack=phase(pull,.1,.28)*(1-phase(pull,.3,.4));
  toCircle[0][0]+=17*reachBack;
  toCircle[0][2]+=8*reachBack;
  const reachBase=phase(pull,.05,.26)*(1-phase(pull,.28,.43));
  toCircle[1][0]+=19*reachBase;toCircle[1][1]+=21*reachBase;toCircle[1][2]-=3*reachBase;
  toCircle[2]=V(V([192,82,-21],[218,104,-28],phase(pull,.265,.36)),anchor[2],phase(pull,.36,.50));
  toCircle[0][2]+=8*flex;
  toCircle[0][1]+=50*flex;
  toCircle[1][0]-=3*flex;
  toCircle[2][0]-=3*flex;
  const cinchSeat=blend(feedGuide,[[145,71,-16],[183,95,-7],[191,94,7],[194,78,14]],cinch);
  const guideAround=Math.sin(pi*phase(pull,.5,.83));
  const below=V(cinchSeat[3],first,guideAround*.54);
  below[0]-=24*guideAround;below[1]-=9*guideAround;
  const cinchLeg=blend(toCircle,[[205,74,37],[207,87,34],[210,92,26]],cinch);
  cinchSeat[0][2]-=19*gather;cinchSeat[1][2]-=16*gather;
  cinchSeat[1][1]+=25*gather;
  cinchSeat[1][0]+=4*gather;cinchSeat[1][1]+=6*gather;
  show(head,dir,roll,[...feed,slack,...cinchSeat,below,...arc,...cinchLeg,core[0]]);
}
  const rose='#dc507d',berry='#b52f60',mint='#82c2ba',teal='#008371',pale='#a3d5cc',prior='#e493ab';
  // The working row runs along X. The near strand of each top V faces +Z.
  function pose3d(step,t,key,c,m){
    const a=step.prev,b=step.state;
    const ring=c==='ring',space=c==='space',back=key.endsWith('blo')||c==='chain',front=key==='dec';
    const phase=m.phase,ins=m.insert,exit=m.pull&&a.through.length;
    const split=key==='inc'&&a.posts.length>0;
    const target=(ins?b.target:a.target)-(split?11:0),second=front&&a.through.length&&ins;
    const both=!(front||back||ring||space);
    const focus=front?[target,126,13]:back?[target,129,-11]:both?[target,141,0]:[target,147,0];
    const slope=front?[1,.03,.26]:back?[1,-.02,1.87]:ring||space?[1,.57,1.08]:[1,.27,2.65];
    const loaded=x=>minus([x,focus[1],focus[2]],scale(slope,front?47:both?28:back?35:53));
    const near=front?(second?[target+26,151,30]:[target+8,159,40]):back?[target+3,129,2]:both?[target+14,145,36]:[target+4,163,ring?51:36];
    const base=[m.p[0],m.p[1],29],rest=[1,Math.tan(m.p[2]*pi/180),.064];
    let tip=base,dir=rest,engaged=0;
    if(ins){
      const from=second?loaded(a.target):[m.startX,m.startY,29];
      const entry=phase(0,.39),push=phase(.36,1);
      tip=blend(blend(from,near,entry),loaded(target),push);
      const tilt=second?[1,-.28,.08]:[1,-.18,.13];
      dir=blend(blend(second?slope:[1,m.startSlope,.064],tilt,entry),slope,split?phase(.22,.55):push);
      engaged=push;
    }else if(exit){
      // Retrace the opening first. In a slip stitch continue through the
      // remaining loop on the shaft before returning to the ready pose.
      const retreat=phase(.02,key==='slst'?.42:.56),rise=phase(key==='slst'?.38:.53,key==='slst'?.63:.87);
      const out=front?[212,161,39]:back?[target+3,129,2]:both?[target+15,145,39]:[target+9,161,39];
      tip=blend(blend(loaded(target),out,retreat),base,rise);
      dir=blend(blend(slope,[1,-.15,.1],split?phase(.38,.66):retreat),rest,rise);
      if(ring&&key==='sc')tip[1]+=15*phase(.03,.24)*(1-phase(.39,.60));
      engaged=1-retreat;
    }else if(a.through.length){
      const rock=Math.sin(pi*t);
      tip=add(loaded(target),[-5*rock,4*rock,-4*rock]);
      dir=add(slope,[0,-.04*rock,.035*rock]);engaged=1;
    }
    if(key==='slst'&&exit){
      const draw=phase(0,.31),level=phase(.27,.49),pass=phase(.47,.72),rise=phase(.72,1);
      tip=blend(blend(loaded(target),ring?[220,160,23]:[209,150,26],draw),[185,104,58],level);
      tip=blend(add(tip,[76*pass,0,0]),base,rise);
      dir=blend(blend(slope,[1,0,0],level),rest,rise);
    }
    if(split&&(ins||exit))tip[2]+=34*(ins?phase(0,.26)*(1-phase(.46,.68)):phase(.34,.63)*(1-phase(.83,1)));
    // Rotate the groove toward the viewer for the draw, then let the loop
    // ride onto the shaft before returning the hook to its resting angle.
    const capture=m.pull?pi*(1-.60*phase(.02,.26)+.60*phase(exit&&key!=='slst'?.48:.64,.84)):
      step.type==='wrap'?pi*phase(.03,.56):m.roll*pi;
    const roll=m.pull||step.type==='wrap'?capture*(1-phase(.84,1)):capture;
    const ax=frame(tip,dir),tool=frame(tip,dir,roll);
    const total=a.loops.filter(l=>!b.loops.includes(l)).length;
    const seats=m.seats.map(s=>{
      let pos=s.x-m.p[0];
      if(!s.lead){
        const held=front?(a.through.length===2||second?146:86):both?112:ring?122:108;
        let slot=held+24*s.old;
        if(second)slot=mix(86,146,engaged);
        if(second||a.through.length&&b.through.length)pos=slot;
        else if(ins||exit)pos=mix(pos,slot,engaged);
        if(ring&&ins)pos-=13*phase(.01,.21)*(1-phase(.56,.86));
      }else pos=mix(18,52,s.slide);
      if(!s.lead&&m.pull&&!b.loops.includes(s.l)){
        // Leave the old loop on the shaft until the groove, lip and nose
        // have passed it. Give the incoming bight space inside that loop.
        const slip=key==='slst';
        const gap=slip?mix(both?112:108,-11,phase(.37,.68)):s.x-m.sweep;
        // Each old loop slides down its own track. Keep the loop
        // open until the lip clears it, without deleting the cast-off yarn.
        const leave=slip?.617:total===1?.535:total===2?[.398,.564][s.old]:[.344,.448,.582][s.old];
        const off=phase(leave,Math.min(.932,leave+.32));
        const open=ease((43-gap)/24)*(1-off);
        return {...s,pos:gap,off,open,leave};
      }
      return {...s,pos};
    });
    return {tip,dir,roll,ax,tool,seats,catchAxis:frame(tip,dir,capture),capture,ring,space,back,front,engaged,focus,phase,target};
  }

  function cloth3d(g,step,key,c,m,h){
    const {prev:a,state:b}=step;
    const {phase,front,back,ring,space}=h;
    const chain=key==='ch',foundation=c==='chain';
    const tube=(pts,shade=mint,r=4.5)=>g.tube(pts,r,shade);
    // Lean the previous stitch away from the hook while the old loop
    // travels along the shaft. Its foot stays in the same row.
    const prevPost=c==='row'&&!chain&&key!=='slst';
    const offset=prevPost?(front?-34:back?-45:-25):front||back?-23:0;
    const priorTop=ring?[273,117,5]:space?[266,109,12]:key==='slst'?[262,133,1]:[260,key==='tr'?90:key==='dc'?98:111,13+offset];
    const origin=chain?[200,123,7]:[priorTop[0],priorTop[1]-10,priorTop[2]+3];
    // The returning leg joins the front of the same V throughout.
    // Keep its endpoint away from the bisector between the two legs.
    if(prevPost){
      origin[0]-=back?13:18;
      origin[1]+=5;
      origin[2]+=back?12:15;
    }
    const topV=(x,y,z,w,shade)=>tube([[x-w,y+3,z],[x-9,y-4,z-9],[x+9,y-4,z-8],[x+w,y+1,z],[x+9,y+4,z+8],[x-11,y+5,z+9],[x-w,y+3,z]],shade,4.25);
    const link=(x,y,z,shade,k=1)=>tube([[x-8*k,y-14*k,z-5],[x-12*k,y+2*k,z+1],[x,y+16*k,z+4],[x+11*k,y+2*k,z-2],[x+7*k,y-13*k,z+6],[x,y-15*k,z+3],[x-8*k,y-14*k,z-5]],shade,4.5);
    if(chain){
      
      return {origin};
    }
    function row(x){
      const flex=key==='inc'&&x===200&&a.posts.length?
        (b.through.length?(a.through.length?1:phase(0,.4)):a.through.length?1-phase(.48,.84):0):0;
      tube([[x-17-9*flex,144+7*flex,-6],[x-22-5*flex,161,-10],[x-8,183,-10],[x,197,1],[x+9,179,10],[x+15,154,12],[x+18,143,4]],pale,5.2);
      tube([[x-19,179,-9],[x-13,168,8],[x+8,168,14],[x+20,145,-7]],mint,4.6);
      topV(x,191,0,30,pale);
    }
    if(ring){
      const curve=[[286,162,6],[267,187,14],[207,197,14],[142,190,10],[113,166,0],[132,142,-5],[200,124,-9],[258,133,-3],[286,162,6]];
      tube(curve,mint);
      tube([[55,179,19],[90,170,17],[132,150,7],[200,134,2],[255,142,5],[270,150,9],[279,165,17]],teal);
    }else if(space){
      for(const x of [80,132,268,320]){row(x);topV(x,143,0,27,mint)}
      topV(164,129,-1,20,teal);topV(238,131,1,21,teal);
      tube([[170,124,1],[182,117,0],[200,116,-1],[218,118,0],[229,126,1]],teal,4.25);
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
          const arc=[[x-25,150,side*5.1],[x-20,146-8*move,z*.75],[cx-7,middle,depth],[cx+7,middle,depth],[x+20,146-8*move,z*.75],[x+25,150,side*5.1]];
          const rise=front&&side>0?(caught?(next?1:1-phase(.38,.62)):next?phase(.34,.58):0):0;
          if(rise>0){
            // The lifted front loop must stay on the shaft while the
            // hook picks up its neighbour. Route the legs on opposite
            // sides before the tip enters and release after it clears.
            const center=(cx-h.tip[0])/h.ax.x[0];
            const eye=[[-14,14,7],[-11,4,15],[-8,-8,13],[-4,-15,5],[4,-15,-5],[8,-8,-13],[11,4,-15],[14,14,-7]];
            const lifted=eye.map(([d,y,z],i)=>blend(arc[1+(i>>1)],h.ax.point(center+d,y,z),rise));
            tube([arc[0],...lifted,arc[5]],shade,4.5);
          }else tube(arc,shade,4.5);
        }
      }
    }
    function post(x,y,feet,n,shade,f=1,cap=true){
      const tilt=x===260?offset:0;
      const fy=back&&x!==260?134:front?151:153;
      const ty=mix(fy,y,f);
      for(const fx of feet){
        const cx=mix(fx,x,f);
        const z=back?-6:front?-2:2;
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
    if(ring){
      // The securing chain wraps around the ring and its tail, behind
      // the hook's approach. Keep the two legs out of the entry opening.
      tube([[273,116,8],[276,127,15],[273,148,20],[268,158,14],
        [262,159,2],[260,149,-10],[261,134,-15],[266,120,-11],
        [272,115,-4],[273,116,8]],prior);
    }else if(foundation||space){
      link(priorTop[0],priorTop[1]+14,priorTop[2],prior);
    }else if(key!=='slst')post(priorTop[0],priorTop[1],[260],key==='tr'?3:key==='dc'?2:1,prior);
    else topV(260,135,3,17,prior);
    return {origin};
  }



  function active3d(g,step,key,c,m,h,cloth){
    const {prev:a,state:b,type}=step,{ax,seats,phase,front,back}=h;
    const p=cloth.origin,lead=seats[0].lead?seats[0]:null;
    const at=(x)=>[front?170:x,back?133:153,front?20:back?-9:0];
    const aperture=x=>at(key==='inc'?(a.posts.length?189:214):x);
    const mixPath=(path,target,w)=>path.map((v,i)=>blend(v,target[i],w));
    // Every held arc and its cast-off bend own the same thirteen nodes.
    // As the hook withdraws, the strand itself becomes the next stitch.
    function fixed(knots,gate=null){
      const lengths=[0];
      for(let i=1;i<knots.length;i++)lengths.push(lengths[i-1]+mag(minus(knots[i],knots[i-1])));
      let j=1;
      const arc=Array.from({length:13},(_,i)=>{
        const d=lengths.at(-1)*i/12;
        while(j+1<knots.length&&lengths[j]<d)j++;
        return blend(knots[j-1],knots[j],(d-lengths[j-1])/(lengths[j]-lengths[j-1]||1));
      });
      return {arc,gate,held:0};
    }
    function anchor(x,y,v){
      return fixed([[x-10,y+20,v-14],[x-18,y+12,v-9],[x-20,y+4,v+5],
        [x-10,y+2,v+16],[x+11,y+4,v+14],[x+20,y,v+1],
        [x+11,y-4,v-9],[x,y-4,v-10],[x-6,y-3,v-9]]);
    }
    function foot(gate,x,y){
      const [fx,fy,z]=gate,d=back?11:16;
      return fixed([[fx-8,fy-6,z+d+5],[mix(fx,x,.48)-11,mix(fy,y,.5),z+d+9],
        [x-11,y+4,26],[x-4,y-1,21],[x+8,y+3,21],
        [mix(fx,x,.48)+11,mix(fy,y,.46),z+d+8],[fx+8,fy-6,z+d+4]],gate);
    }
    function body(s){
      if(key==='ch')return [fixed([[205,101,20],[212,106,14],[210,118,5],
        [200,122,-3],[190,116,1],[188,104,11],[193,99,22],[198,103,26]])];
      if(key==='slst')return [fixed([[195,147,19],[187,137,24],[183,128,16],[190,124,6],
        [204,126,2],[219,131,9],[224,135,17],[231,135,23]],at(200))];
      if(key==='dc'||key==='tr'){
        const n=s.posts.length?s.posts[0].links:s.partial;
        const rows=[];
        for(let j=n-1;j>=1;j--){
          const y=123-21*j;
          rows.push(fixed([[193,y-1,4],[182,y+2,8],[184,y+6,25],
            [201,y+7,33],[218,y+9,23],[216,y+13,4],[202,y+15,-4]]));
        }
        rows.push(foot(at(200),200,125));
        for(let j=0;j<n;j++){
          const y=127-21*j;
          rows.push(fixed([[215,y+9,-14],[221,y+4,1],[218,y+1,26],[207,y+2,39],
            [189,y,37],[177,y-2,22],[179,y-3,4],[190,y-4,-8],[210,y-5,-7]]));
        }
        return rows;
      }
      const rows=[];
      for(let i=s.posts.length-1;i>=0;i--){
        const r=s.posts[i],x=r.x,y=r.top;
        if(key==='sc2tog'){
          rows.push(foot(at(140),156,y+8),foot(at(200),188,y+8));
        }else{
          const fx=key==='inc'?(i?189:214):r.base;
          rows.push(foot(at(fx),x,y+9));
        }
        if(key==='hdc'||key==='hdcblo')rows.push(fixed([[214,130,-18],[222,130,1],
          [218,123,23],[208,123,35],[190,122,35],[179,119,23],[178,119,3],[184,115,-4]]));
        rows.push(anchor(x,y,21));
      }
      return rows;
    }
    // Walk the material, including any previous stitch carried by a held
    // loop. Dropped loops keep their position in this list at every frame.
    const settled=type==='finish'?body(b):[];
    const chain=[];
    let k=0;
    for(const s of seats){
      if(s.lead)continue;
      const stays=b.loops.includes(s.l),ground=stays?null:settled[k];
      const curve=[];
      for(let i=0;i<=12;i++){
        const u=i/12,alpha=.68+(2*pi-1.36)*u;
        const r=11.65+(s.open||0)*8;
        curve.push(ax.point(s.pos+(u-.5)*13,Math.cos(alpha)*r,Math.sin(alpha)*r));
      }
      const gate=s.l.kind==='pickup'?aperture(s.l.x):null;
      const slide=ground?s.off:0;
      const row={arc:ground?mixPath(curve,ground.arc,slide):curve,gate,held:1-slide};
      if(key==='slst'&&ground){row.gate=ground.gate;row.thread=phase(.12,.43)}
      chain.push(row);k++;
      if((s.l.kind==='done'||s.l.kind==='partial')&&key!=='inc'){
        const old=body(a);
        for(const part of old){chain.push(part);k++}
      }
    }
    const pts=[[-78,25,-60],[23,24,-51]];
    // Keep one continuous strand from the feeder to the old loop.
    if(key==='slst'){
      const ring=h.ring,draw=type==='finish',catching=type==='catch';
      const u=draw?phase(0,.31):0,level=draw?phase(.27,.49):0;
      const pass=draw?phase(.47,.72):0,rise=draw?phase(.72,1):0;
      const grip=draw||catching?1:phase(.19,.48);
      const slot=draw?mix(mix(ring?122:112,44,u),48,level)-76*pass:seats.at(-1).pos;
      const start=ax.point(slot,0,0);
      const end=blend([233,104,58],[214,121,36],rise);
      const seat=frame(blend(start,end,level),blend(ax.x,[Math.cos(rise*1.45),-Math.sin(rise*1.45),0],rise));
      const radius=mix(11.65,22,level)-9*rise;
      const loop=[];
      for(let i=0;i<=12;i++){
        const v=i/12,a=.68+(2*pi-1.36)*v;
        loop.push(seat.point((v-.5)*13,Math.cos(a)*radius,Math.sin(a)*radius));
      }
      const winding=catching?phase(0,.98):draw?1:0;
      const loose=blend(add(loop[0],[-56,-31,13]),[110,84,-36],grip);
      if(lead){
        const arc=[];
        for(let i=0;i<=12;i++){
          const v=i/12,theta=2*v-1;
          const angle=mix(pi+theta*(theta<0?1.22:2.06),.68+(2*pi-1.36)*v,lead.slide);
          const x=mix(18+theta*(1.2+7*theta*theta),lead.pos+(v-.5)*13,lead.slide);
          const r=mix(7+8*Math.abs(theta)**1.3,11.65,lead.slide);
          const path=ax.point(x,Math.cos(angle)*r,Math.sin(angle)*r);
          const around=ax.point(-16,Math.cos(angle)*(r+6),Math.sin(angle)*(r+6));
          const before=blend(loose,ax.point(-16,12,22),ease(winding/.48));
          arc.push(blend(blend(before,around,ease((winding-.32)/.36)),path,ease((winding-.58)/.42)));
        }
        const entry=draw?phase(.08,.28):0;
        const gateY=ring?162:151;
        const notch=(sgn,pt)=>{
          const k=sgn>0?1:-1;
          const a=blend(pt,[200-8*k,gateY-21,-31],entry);
          const b=blend(pt,[200-8*k,gateY,-15],entry);
          const c=blend(pt,[200-8*k,gateY,15],entry);
          const d=blend(pt,blend([200-7*k,gateY,32],seat.point(-27,9,8*k),level),entry);
          return [a,b,c,d,blend(pt,seat.point(0,9,8*k),pass)];
        };
        pts.push(blend(blend(loose,add(arc[0],[-56,-31,27]),winding),[122,78,-47],entry));
        pts.push(...notch(1,arc[0]),...arc,...notch(-1,arc.at(-1)).reverse());
        pts.push(blend(pts.at(-1),ax.point(-14,-12,-26),(draw?1:phase(.52,.8))*(1-entry)));
      }else pts.push(loose);
      const bridge=[[137,95,-40],[160,99,-19],[180,102,11],[191,126,35]];
      const tuck=draw?phase(.12,.34):0;
      const places=[[208,124,-29],[210,100,-23],[211,98,9],[221,133,30]];
      for(let j=0;j<bridge.length;j++)pts.push(blend(loop[0],blend(bridge[j],places[j],tuck),grip));
      pts.push(blend(loop[0],seat.point(-12,17,21),grip),...loop);
      pts.push(seat.point(8,17,-16),[250,107,32],add(p,[5,-7,12]),p);
      pts[1]=blend(pts[0],pts[2],.54);
      g.tube(pts,4.55,rose,'yarn',true);
      g.hook(h.tip,h.dir,h.roll);
      return;
    }
    function expand(row){
      if(!row.gate)return row.arc;
      const [x,y,z]=row.gate,v=back?10:15;
      return [[x-9,y-19,z-v-8],[x-7,y,z-v],[x-7,y,z+v],
        ...row.arc,[x+7,y,z+v],[x+7,y,z-v]];
    }
    const approach=(q,captured)=>add(q,[-56,-31,13+14*captured]);
    const first=chain[0],entry=expand(first)[0];
    const prep=first.gate&&key!=='slst';
    const grip=prep?0:a.through.length&&m.insert?1:h.engaged;
    const tallRow=['hdc','dc','tr'].includes(key)&&(c==='row'||c==='space');
    const overTop=key==='sc'&&c!=='chain'||key==='inc'||tallRow||key==='hdcblo';
    const ringEntry=overTop&&(m.insert||type==='catch'&&a.through.length);
    const loose=ringEntry?blend(approach(first.arc[0],0),[112,89,-42],m.insert?phase(.24,.57):1):blend(prep?pts.at(-1):approach(first.arc[0],0),ax.point(-8,-5,27),grip);
    const start=prep?blend(loose,entry,.63):loose;
    const winding=type==='catch'?phase(0,.98):lead?.wound;
    if(lead){
      // Swing the strand around the tip before seating it. The feeder and
      // the stitch leg remain on opposite sides of the lip throughout.
      const arc=[],w=winding;
      for(let i=0;i<=12;i++){
        const u=i/12,theta=2*u-1,alpha=.68+(2*pi-1.36)*u;
        const swing=m.pull?(pi-h.capture)/(.60*pi):0;
        const center=pi*(1-.60*swing);
        const turn=center+theta*(theta<0?1.22-.51*swing:2.06+1.47*swing);
        const angle=mix(turn,alpha,lead.slide);
        const x=mix(18+theta*(1.2+7*theta*theta),lead.pos+(u-.5)*13,lead.slide);
        const r=mix(7+8*Math.abs(theta)**1.3,11.65,lead.slide);
        const path=ax.point(x,Math.cos(angle)*r,Math.sin(angle)*r);
        const around=ax.point(-16,Math.cos(angle)*(r+6),Math.sin(angle)*(r+6));
        const transit=ax.point(-16,12,first.gate?-22:22);
        const before=blend(start,transit,ease(w/.48));
        arc.push(blend(blend(before,around,ease((w-.32)/.36)),path,ease((w-.58)/.42)));
      }
      const gate=type==='lift'?aperture(lead.l.x):null;
      const thread=gate?phase(.14,.52):0;
      chain.unshift({arc,gate,held:1,thread,w});
    }
    const init=chain[0],armed=lead?1-lead.slide:0;
    const pre=approach(init.arc[0],armed);
    pts.push(lead?blend(blend(loose,pre,winding),pts.at(-1),init.thread):loose);
    const starts=[];
    for(let i=0;i<chain.length;i++){
      const row=chain[i];
      let path=expand(row);
      if(row.gate&&row.thread!==undefined&&row.thread<1){
        const a=row.arc[0],b=row.arc.at(-1);
        const u=row.thread;
        path=mixPath([a,a,a,...row.arc,b,b],path,u);
        const sweep=Math.sin(u*pi);
        if(key==='slst')for(let j=0;j<3;j++)path[j]=add(path[j],scale(ax.y,16*sweep));
        if(i===0){
          for(const j of [0,1,2,16,17]){
            const entering=j<3,d=minus(path[j],h.tip);
            const x=dot(d,ax.x),y=dot(d,ax.y),z=dot(d,ax.z);
            path[j]=ax.point(x-(entering?21:16)*sweep,y+12*sweep,z+(entering?6:-6)*sweep);
          }
        }
      }
      if((type==='lift'||key==='slst')&&row.gate&&row.thread!==undefined){
        const u=row.thread*(1-phase(.64,.87));
        path.splice(3,0,blend(path[3],ax.point(-10,15,11),u));
      }
      const bridge=overTop&&((m.insert&&!i)||(i===1&&(a.through.length||chain[0].gate))||(i===2&&chain[1].gate));
      if(bridge){
        // The feed goes over both strands. During the catch keep this arm
        // forward of the ring and draw only the captured bight through it.
        const u=m.insert?phase(.24,.57):1;
        const d=m.insert?0:chain[i-1].thread??(chain[i-1].gate?1:0);
        const rear=!h.ring?[[149,95,-63],[167,94,-41],[176,90,-8],[185,108,41],[193,132,56]]:[[128,92,-42],[146,99,-23],[166,110,14],[181,127,32],[196,144,41]];
        const settled=key==='hdcblo'?[[207,122,-31],[207,98,-30],[209,93,-8],[212,106,13],[196,123,24]]:!h.ring?[[209,129,-32],[208,102,-26],[207,96,0],[211,108,32],[194,139,46]]:[[205,133,-20],[204,115,-14],[204,110,7],[206,122,23],[191,144,37]];
        if(type==='lift'){
          const sweep=phase(.25,.55)*(1-phase(.78,1));
          settled[3]=blend(settled[3],[207,119,15],sweep);
          settled[4]=blend(settled[4],[191,114,53],sweep);
        }
        if(key==='sc'&&c==='row'&&i&&a.through.length){
          // Sweep behind the tip once without doubling back at the nose.
          const swing=(type==='lift'?1:phase(.38,.91))*(1-d);
          rear[0]=blend(rear[0],ax.point(-16,-14,-20),swing);
        }
        if(i&&a.through.length&&h.ring){
          const swing=(type==='lift'?1:phase(.36,.89))*(1-d);
          rear[0]=blend(rear[0],ax.point(35,-13,-16),swing);
          rear[1]=blend(rear[1],ax.point(42,-21,4),swing);
          rear[2]=blend(rear[2],ax.point(55,-28,19),swing);
        }
        if((tallRow||key==='hdcblo')&&m.insert)pts.push(blend(pts.at(-1),path[0],.5*(1-u)));
        for(let j=0;j<rear.length;j++){
          const guide=blend(path[0],blend(rear[j],settled[j],d),u);
          if(m.insert){
            const sweep=Math.sin(u*pi);
            guide[1]-=16*sweep;guide[2]+=39*sweep;
          }
          pts.push(guide);
        }
        const held=seats[i];
        pts.push(blend(path[0],ax.point(held.pos-11,7,type==='lift'?17+16*phase(.45,.66):17),u*(type==='lift'?1-phase(.65,.82):1-d)));
      }else if(!i){
        const f=lead?(lead.thread||lead.slide):1;
        const base=blend(pts.at(-1),path[0],row.gate?.63:0);
        pts.push(blend(path[0],base,f),blend(path[0],blend(base,path[0],.5),f));
      }
      if(i&&!bridge){
        const prev=chain[i-1],avg=blend(pts.at(-1),path[0],.5);
        const d=minus(avg,h.tip),l=dot(d,ax.x);
        const around=ax.point(l,Math.max(14,dot(d,ax.y)+3),0);
        const contact=(1-(prev.thread??(prev.gate?1:0)))*(1-(row.thread??(row.gate?1:0)));
        const strength=prev.held*row.held*(prev.w??1)*contact;
        pts.push(blend(avg,around,strength));
      }
      starts.push(pts.length);pts.push(...path);
    }
    const end=pts.at(-1);
    const held=chain.at(-1).held,delta=minus(end,h.tip);
    const low=ax.point(dot(delta,ax.x)+1,15,-14);
    const returnLeg=c==='row'&&key!=='ch'&&key!=='slst'?[-4,-7,11]:[5,2,-8];
    if(h.ring&&key==='sc'){
      // Keep the leg leading to the securing chain on the near side.
      const elbow=[245,117,41];
      pts.push(blend(end,elbow,.61),[260,106,32],[271,106,18],p);
    }else pts.push(blend(add(blend(end,p,.52),[3,-7,12]),low,held),blend(add(p,[3,-4,10]),add(p,returnLeg),held),p);
    if((key==='dc'||key==='tr')&&(type==='finish'||type==='catch'&&a.partial)){
      // Each partial stitch leaves one live loop and a pair of eyes
      // beneath it. Keep the yarn threaded through all the earlier pairs
      // as the next pair slides off the shaft and settles above them.
      const level=a.partial||0,draw=type==='finish',f=draw?phase(.06,.23):0;
      function eye(k,j,s){
        const u=s?s.off:1,x=200,y=127-28*k-15*j;
        const center=s?blend(ax.point(s.pos,0,0),[x,y,27],u):[x,y,27];
        const tx=unit(blend(ax.x,[0,-1,0],u));
        const ty=unit(blend(ax.y,[1,0,0],u)),tz=unit(cross(tx,ty)),up=cross(tz,tx);
        const radius=s?11.65+10*ease((43-s.pos)/26)-5*u:16.65;
        const arc=Array.from({length:13},(_,i)=>{
          const a=.68+(2*pi-1.36)*i/12;
          return add(add(center,scale(tx,(i/12-.5)*13)),add(scale(up,Math.cos(a)*radius),scale(tz,Math.sin(a)*radius)));
        });
        const anchor=s?blend(ax.point(Math.min(-4,s.pos),0,0),center,u):center;
        return {arc,leg:(x,z)=>add(add(anchor,scale(tx,x)),scale(tz,z))};
      }
      const front=(k)=>[176,115-28*k,53];
      const join=(k)=>[226,120-28*k,22];
      const returnPath=tallRow?[[209,129,-32],[208,102,-26],[207,96,0],[211,108,32],[194,139,46]]:[];
      const carry=(k,gate)=>{
        if(!k)return expand({arc:gate,gate:at(200)});
        const A=eye(k-1,0),B=eye(k-1,1);
        return [front(k-1),A.leg(-16,10),A.leg(0,9),B.leg(0,10),...gate,
          B.leg(0,-10),A.leg(0,-9),A.leg(-15,-10),...carry(k-1,A.arc),...(k===1?returnPath:[]),join(k-1),...B.arc];
      };
      // Two arcs per completed pull sit between the two held loops.
      const index=2+level*2;
      const A=eye(level,0,draw?seats[1]:null),B=eye(level,1,draw?seats[2]:null);
      const gate=draw?A.arc:chain[1].arc;
      const route=carry(level,gate);
      const base=level?route[0]:pts[18];
      const result=pts.slice(0,2);
      if(draw){
        const first=pts[5],last=pts[17];
        result.push(blend(pts[2],front(level),seats[1].off),
          blend(first,A.leg(-16,10),f),blend(first,A.leg(0,9),f),blend(first,B.leg(0,10),f),
          ...pts.slice(5,18),blend(last,B.leg(0,-10),f),blend(last,A.leg(0,-9),f),
          blend(base,A.leg(-15,-10),f));
      }else{
        result.push(blend(base,pts[2],winding));
        const shift=scale(minus(base,start),1-ease(winding/.48));
        for(const pt of pts.slice(5,18))result.push(add(pt,shift));
      }
      const before=level?[238,100-24*(level-1),12]:pts[starts[index]-1];
      result.push(...route,...(!level?returnPath:[]),blend(before,join(level),draw?seats[2].off:0),...(draw?B.arc:chain[index].arc));
      const next=starts[index+1];
      if(next!==undefined){
        result.push(blend(pts[next-1],[238,100-24*level,12],draw?seats[2].off:0),...pts.slice(next));
      }else result.push(...pts.slice(starts[index]+13));
      pts.length=0;pts.push(...result);
    }
    if(type==='finish'&&['ch','sc','scblo','dec','sc2tog','hdc','hdcblo','inc'].includes(key)){
      // As each loop clears the nose, tip its axis upright and let it
      // settle around both legs of the new bight. Keeping these paths
      // linked prevents a settling loop from cutting through the stitch.
      const feed=phase(.06,.23);
      const rings=[],n=seats.length-1,x=lead.l.x;
      // Five feed points and the thirteen-point bight precede the first join.

      for(let j=0;j<n;j++){
        const s=seats[j+1],u=s.off;
        const c=blend(ax.point(s.pos,0,0),key==='ch'?[x,97,17]:[x,119-(n===2?28:20)*j,27],u);
        const tangent=unit(blend(ax.x,key==='ch'?[0,-.65,.76]:[0,-1,0],u));
        const norm=unit(cross([0,0,1],tangent)),angle=key==='ch'?1.03*u:0;
        const side=add(scale(norm,Math.cos(angle)),scale(cross(tangent,norm),Math.sin(angle))),z=cross(tangent,side);
        const basis={z,point:(a,b,d)=>add(add(c,scale(tangent,a)),add(scale(side,b),scale(z,d)))};
        const index=starts[j+1],start=index+(chain[j+1].gate?3:0);
        if(j)pts[index-1]=blend(pts[index-1],[x+37,124-19*(j-1),22],u);

        for(let i=0;i<=12;i++){
          const a=.68+(2*pi-1.36)*i/12,r=11.65+10*ease((43-s.pos)/26)-3*u;
          pts[start+i]=basis.point((i/12-.5)*13,r*Math.cos(a),r*Math.sin(a));
        }
        const center=blend(ax.point(Math.min(-4,s.pos),0,0),c,u);
        rings.push({c:center,x:tangent,z:basis.z});
      }
      const a=rings[0];
      // The two legs travel in opposite directions through the same eyes.
      const point=(r,x,z)=>add(add(r.c,scale(r.x,x)),scale(r.z,z));
      pts[2]=blend(pts[2],key==='ch'?[x-53,78,29]:[x-41,111,65],seats[1].off);
      pts[3]=blend(pts[3],point(a,-20,10),feed);
      pts[4]=blend(pts[4],point(a,0,9),feed);
      pts[18]=blend(pts[18],point(a,-19,-10),feed);
      pts[pts.length-2]=blend(pts.at(-2),blend(pts.at(-3),p,.70),phase(.06,.26));
      pts.splice(18,0,...rings.slice().reverse().map((r,i)=>blend(pts[17],point(r,0,i===n-1?-9:-10),feed)));
      pts.splice(5,0,...rings.slice(1).map(r=>blend(pts[5],point(r,0,10),feed)));
    }

    if(key==='inc'&&a.posts.length){
      // Keep the complete first post when entering the same opening again.
      const x=a.posts[0].x;
      const loop=y=>Array.from({length:13},(_,i)=>{
        const v=i/12,a=.68+(2*pi-1.36)*v;
        return [x+18.65*Math.cos(a),y+(.5-v)*13,27+18.65*Math.sin(a)];
      });
      const lower=loop(119),upper=loop(91);
      const last=add(blend([x-6,a.posts[0].top-3,12],p,.52),[3,-7,12]);
      const post=[[x,91,17],[x,119,18],[x,138,17],
        [205,134,-23],[207,153,-15],[207,153,15],...lower,
        [221,153,15],[221,153,-15],[209,129,-32],[208,102,-26],
        [207,96,0],[211,108,32],[194,139,46],[x+37,124,22],...upper,
        last,blend(last,p,.70),p];
      pts.splice(pts.length-3,3,...post);
      const index=starts[seats.length-1]+(type==='finish'?3:0);
      const priorFeed=[[x,139,37],[x,119,36],[x,91,37]];
      if(m.insert){
        pts[2]=blend([x-41,111,65],pts[2],phase(0,.24));
        for(let j=3;j<index;j++)pts[j]=blend(priorFeed[0],pts[j],phase(.05,.24));
      }
      // Ease the first post to the right to make room for a second pass.
      // Keep its base and the tie-in to the previous stitch stationary.
      const bend=m.insert?phase(0,.22):1;
      for(const pt of [...post.slice(0,-3),...priorFeed]){
        const f=bend*ease((151-pt[1])/42);
        pt[0]+=15*f;pt[2]-=17*f;pt[1]+=7*f;
      }
      pts.splice(index,0,...priorFeed);
    }

    pts[1]=blend(pts[0],pts[2],.54);
    if(key==='ch'){
      // The last leg of the active loop continues directly into the
      // upper chain link. A color change marks the join on the strand.
      const top=[p];
      for(const y of [143,171,199]){
        top.push([191,y-12,4],[188,y+2,8],[200,y+16,13],[212,y+2,5],
          [210,y-11,0],[203,y-15,-5],[198,y-5,-8],[200,y+11,-7]);
      }
      top.push([203,224,-5],[191,255,1]);
      const wrap=top.slice(1).reduce((d,q,i)=>d+mag(minus(top[i],q)),0);
      g.tube([...pts.slice(0,-1),...top],4.55,{feed:rose,mint,green:mint,tail:0,wrap},'yarn',true);
    }else g.tube(pts,4.55,rose,'yarn',true);
    g.hook(h.tip,h.dir,h.roll);
  }
  function createGeometry(g,step,t,key,context,m){
    g.clear();
    function capture(u,live){
      const parts=[];
      const batch=live&&!g.solve?g:{
        tube:(...args)=>parts.push(args),
        hook:(tip,dir,roll)=>live?g.hook(tip,dir,roll):g.guard(tip,frame(tip,dir,roll))
      };
      if(step.type==='ring'){
        const yarn=[];
        ring3d({tube:(...args)=>yarn.push(args),hook:(...args)=>batch.hook(...args)},step,u,key==='magic');
        for(const [i,args] of yarn.entries())batch.tube(...args,'yarn',i===yarn.length-1);
        const stage=step.state.stage;
        if(live&&stage<2&&g.focus)g.focus=blend([185,83,-4],g.focus,stage===0?0:ease((u-.12)/.39));
      }else{
        const motion=live?m:m.sample(u),h=pose3d(step,u,key,context,motion);
        g.guard(h.tip,h.tool);
        const cloth=cloth3d(batch,step,key,context,motion,h);
        active3d(batch,step,key,context,motion,h,cloth);
      }
      return parts;
    }
    const sections=capture(t,true);
    if(g.solve){
      const id=[key,context,step.type,step.state.stage,step.prev.target,step.state.target,step.prev.partial,
        step.prev.posts.length,step.prev.loops.map(l=>l.id),step.prev.through,step.state.through].join('/');
      const sample=u=>capture(u,false);
      // The extra wraps in tall stitches leave less room for acceleration.
      sample.continuous=step.type!=='ring';
      // Feed a little more working yarn into the second increase pickup
      // so the first loop stays over the shaft as the hook retracts.
      sample.secondPickup=key==='inc'&&step.prev.posts.length>0&&step.type==='lift';
      sample.speed=key==='dc'||key==='tr'?(context==='ring' ? .60 : .55):.65;
      sample.tallLift=(context==='ring'||context==='space')&&step.type==='lift'&&(key==='tr'||key==='dc'||key==='hdc');
      sample.start=key+'/'+context+JSON.stringify(step.prev);
      sample.end=key+'/'+context+JSON.stringify(step.state);
      g.solve(sections,id,t,step.type==='ring'||m?.sample?sample:null,step.state.stage===4?68:36);
    }
  }
  // Reproject the current mesh during inspection. Camera movement does not
  // advance the lesson or restart a step.
  window.createLoopOrbit=function(canvas,onInspect,onChange,onFailure){
    const home=()=>({yaw:-.23,pitch:.34,zoom:1,dx:0,dy:0});
    const presets={front:[0,0],top:[0,pi/2],side:[pi/2,.05],back:[pi,0]};
    let flat=false,cam=home(),name='home',left=false,disposed=false,ready=false,drawFrame=0;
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
      const view=flat?{yaw:0,pitch:.06,zoom:1,dx:0,dy:0}:cam;
      renderer.draw(g.data,g.indices,camera3d(W,H,view,left),dirty);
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
      if(flat||e.button!==0||active.size>=2)return;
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
      if(flat)return;
      e.preventDefault();
      onInspect();
      const [x,y]=coords(e);
      zoomBy(Math.exp(-e.deltaY*(e.deltaMode ? .046 : .002)),x/canvas.clientWidth,y/canvas.clientHeight);
    },{passive:false});
    listen('keydown',e=>{
      if(flat)return;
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
      flat(value){flat=value;active.clear();canvas.classList.remove('lt-grab')},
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
