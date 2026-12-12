/* Interactive demos. A lesson places <div data-demo="name"></div>; app.js calls Demos[name](el). */
(function(){
const S=()=>window.IOSSim;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const D={};

/* 1. Binary octet: tap bits to build a number, then a target challenge */
D.binary=el=>{
  let bits=[0,0,0,0,0,0,0,0],target=null;
  el.innerHTML=`<h4>Build an octet</h4><p class="sub" style="margin:0">Tap a bit to turn it on. Each position is worth double the one to its right.</p>
  <div class="bits"></div><p class="mono" style="font-size:20px;margin:6px 0">Decimal: <b class="v">0</b> &nbsp; Binary: <b class="b">00000000</b></p>
  <div class="row"><button class="btn g" data-a="t">Give me a target</button><button class="btn g" data-a="c">Clear</button></div><p class="msg" style="margin:10px 0 0"></p>`;
  const W=[128,64,32,16,8,4,2,1];
  const draw=()=>{el.querySelector('.bits').innerHTML=bits.map((b,i)=>`<button class="${b?'on':''}" data-i="${i}" aria-pressed="${!!b}">${b}<small>${W[i]}</small></button>`).join('');
    const v=bits.reduce((a,b,i)=>a+b*W[i],0);el.querySelector('.v').textContent=v;el.querySelector('.b').textContent=bits.join('');
    const m=el.querySelector('.msg');if(target!=null)m.innerHTML=v===target?`<b style="color:var(--aq)">Got it.</b> ${target} = ${bits.join('')}. Tap “Give me a target” for another.`:`Make <b>${target}</b>. Start from 128 and work right: if the value fits, turn the bit on and subtract it.`};
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.i!=null){bits[b.dataset.i]^=1}else if(b.dataset.a==='t'){target=[192,168,172,10,224,240,248,252,255,127,100,63,200,99][Math.floor(Math.random()*14)];bits=bits.map(()=>0)}else if(b.dataset.a==='c'){bits=bits.map(()=>0)}draw()};
  draw();
};

/* 2. Encapsulation: step down and up the stack */
D.encap=el=>{
  const L=[
    {n:'Application data',pdu:'Data',add:'',c:'#ffd23f',desc:'Your browser builds an HTTP request: “GET /index.html”. Layers 5 to 7 (TCP/IP application layer).'},
    {n:'Transport',pdu:'Segment',add:'TCP header: source port 51514, destination port 443, sequence number',c:'#ff8fb3',desc:'TCP adds ports so the right application gets the data, plus sequence numbers so lost pieces can be resent. Layer 4.'},
    {n:'Network',pdu:'Packet',add:'IP header: source 192.168.1.20, destination 203.0.113.80, TTL 64',c:'#3fd0e0',desc:'IP adds logical addresses that stay the same end to end. Routers read this header. Layer 3.'},
    {n:'Data link',pdu:'Frame',add:'Ethernet header: destination MAC (the gateway), source MAC, type 0x0800 … plus FCS trailer',c:'#7fe0ae',desc:'Ethernet adds MAC addresses for this one hop only, and a trailer (FCS) to detect damage. Switches read this. Layer 2.'},
    {n:'Physical',pdu:'Bits',add:'Encoded as voltage, light or radio: 0101101…',c:'#9cc3c9',desc:'The frame becomes signals on copper, fibre or air. Layer 1.'}];
  let k=0;
  el.innerHTML=`<h4>Wrap a web request, layer by layer</h4><div class="stack"></div><p class="d" style="margin:10px 0"></p><div class="row"><button class="btn g" data-a="-">Up a layer</button><button class="btn" data-a="+">Down a layer</button></div>`;
  const draw=()=>{const st=el.querySelector('.stack');
    const hdrs=L.slice(1,k+1).filter(x=>x.n!=='Physical').reverse();
    st.innerHTML=`<div class="layer">${hdrs.map(h=>`<span style="background:${h.c};color:#06222a">${h.pdu==='Segment'?'TCP':h.pdu==='Packet'?'IP':'Eth'} hdr</span>`).join('')}<span style="background:#ffd23f;color:#2a2200">data</span>${k>=3?'<span style="background:#7fe0ae;color:#06222a">FCS</span>':''}</div>`+
      L.map((x,i)=>`<div style="padding:6px 10px;border-radius:8px;${i===k?'background:#12323a;outline:2px solid '+x.c:''}"><b>${i===0?'L7':i===1?'L4':i===2?'L3':i===3?'L2':'L1'} ${x.n}</b> → <span class="mono">${x.pdu}</span>${i===k&&x.add?`<br><small class="sub">${esc(x.add)}</small>`:''}</div>`).join('');
    el.querySelector('.d').textContent=L[k].desc};
  el.onclick=e=>{const a=e.target.dataset.a;if(a==='+')k=Math.min(4,k+1);if(a==='-')k=Math.max(0,k-1);draw()};
  draw();
};

/* 3. Subnet explorer */
D.subnet=el=>{
  el.innerHTML=`<h4>Subnet explorer</h4><label class="sub" for="se-ip">IPv4 address</label><br><input id="se-ip" type="text" value="192.168.10.77" inputmode="decimal">
  <p style="margin:12px 0 0"><label for="se-p">Prefix length: <b class="pl mono">/26</b></label><br><input id="se-p" type="range" min="8" max="30" value="26"></p>
  <pre class="bin" style="margin-top:10px"></pre><div class="grid2"></div>`;
  const ip=el.querySelector('#se-ip'),p=el.querySelector('#se-p');
  const draw=()=>{const n=S().ipN(ip.value.trim());const L=+p.value;el.querySelector('.pl').textContent='/'+L;
    if(n==null){el.querySelector('.bin').textContent='Enter an address like 10.4.7.200';el.querySelector('.grid2').innerHTML='';return}
    const m=L?(0xFFFFFFFF<<(32-L))>>>0:0,net=(n&m)>>>0,bc=(net|(~m>>>0))>>>0;
    const b=n.toString(2).padStart(32,'0'),mb=m.toString(2).padStart(32,'0');
    const col=s=>s.split('').map((c,i)=>`<span class="${i<L?'bn':'bh'}">${c}</span>${i%8===7&&i<31?'.':''}`).join('');
    el.querySelector('.bin').innerHTML=`address ${col(b)}\nmask    ${col(mb)}\n<span class="bn">network bits</span>  <span class="bh">host bits</span>`;
    const mo=Math.floor((L-1)/8),mv=(m>>>(24-8*mo))&255;
    const c=[['Mask',S().ipS(m)],['Block size',`${256-mv} in octet ${mo+1}`],['Network',S().ipS(net)],['Broadcast',S().ipS(bc)],['First usable',S().ipS(net+1)],['Last usable',S().ipS(bc-1)],['Usable hosts',(2**(32-L)-2).toLocaleString()],['Wildcard',S().ipS(~m>>>0)]];
    el.querySelector('.grid2').innerHTML=c.map(x=>`<div class="cell"><small>${x[0]}</small><b>${x[1]}</b></div>`).join('')};
  ip.oninput=draw;p.oninput=draw;draw();
};

/* 4. IPv6: compress/expand and EUI-64 */
D.v6=el=>{
  el.innerHTML=`<h4>IPv6 shortener</h4><label class="sub" for="v6-a">Type any IPv6 address, long or short</label><br><input id="v6-a" type="text" value="2001:0db8:0000:0000:0a00:0000:0000:0001">
  <div class="grid2 r1"></div>
  <h4 style="margin-top:18px">EUI-64 builder</h4><label class="sub" for="v6-m">MAC address</label><br><input id="v6-m" type="text" value="0050.56a1.2b3c"><div class="grid2 r2"></div>`;
  const a=el.querySelector('#v6-a'),m=el.querySelector('#v6-m');
  const draw=()=>{const g=S().v6exp(a.value.trim());
    el.querySelector('.r1').innerHTML=g?[['Full form',g.join(':')],['Leading zeros dropped',g.map(x=>x.replace(/^0+(?=.)/,'')).join(':')],['Shortest (:: once)',S().v6short(g)],['Prefix (first 64 bits)',S().v6short(g.slice(0,4).concat(['0','0','0','0']))+'/64']].map(x=>`<div class="cell"><small>${x[0]}</small><b>${x[1]}</b></div>`).join(''):'<div class="cell"><b>Not a valid IPv6 address yet</b></div>';
    const hx=m.value.replace(/[^0-9a-f]/gi,'');
    if(hx.length===12){const b=hx.toLowerCase().match(/../g);const f=(parseInt(b[0],16)^2).toString(16).padStart(2,'0');
      const id=`${f}${b[1]}:${b[2]}ff:fe${b[3]}:${b[4]}${b[5]}`;
      el.querySelector('.r2').innerHTML=[['1. Split the MAC in half',`${b.slice(0,3).join('')} | ${b.slice(3).join('')}`],['2. Insert FFFE in the middle',`${b.slice(0,3).join('')}fffe${b.slice(3).join('')}`],[`3. Flip bit 7 (${b[0]} → ${f})`,`${f}${b.slice(1,3).join('')}fffe${b.slice(3).join('')}`],['Interface ID',id],['Link-local',S().v6short(S().eui64(hx.match(/..../g).join('.'),['fe80','0','0','0']))]].map(x=>`<div class="cell"><small>${x[0]}</small><b>${x[1]}</b></div>`).join('')}
    else el.querySelector('.r2').innerHTML='<div class="cell"><b>Enter 12 hex digits</b></div>'};
  a.oninput=draw;m.oninput=draw;draw();
};

/* 5. TCP handshake and data exchange */
D.tcp=el=>{
  const st=[
    ['→','SYN','seq=1000','The client picks a random starting sequence number and asks to open a connection.'],
    ['←','SYN, ACK','seq=5000 ack=1001','The server agrees, picks its own sequence number, and acknowledges 1000 by saying “next I expect 1001”.'],
    ['→','ACK','seq=1001 ack=5001','The client confirms. The connection is ESTABLISHED. Three messages: the three-way handshake.'],
    ['→','Data 500 bytes','seq=1001','The client sends 500 bytes of the request.'],
    ['←','ACK','ack=1501','The server says “got everything up to 1500, send 1501 next”. If this ACK never came, the client would resend.'],
    ['→','FIN','seq=1501','When done, each side sends FIN and the other acknowledges it (a four-step close).']];
  let k=0;
  el.innerHTML=`<h4>Open a TCP connection</h4><svg viewBox="0 0 400 ${60+st.length*40}" role="img" aria-label="Message ladder between client and server"></svg><p class="d"></p><div class="row"><button class="btn g" data-a="r">Restart</button><button class="btn" data-a="n">Next message</button></div>`;
  const draw=()=>{const H=60+st.length*40;let s=`<text x="60" y="20" fill="#e9f7f8" text-anchor="middle" font-size="15">Client</text><text x="340" y="20" fill="#e9f7f8" text-anchor="middle" font-size="15">Server :443</text><line x1="60" y1="30" x2="60" y2="${H}" stroke="#1d4f5d" stroke-width="3"/><line x1="340" y1="30" x2="340" y2="${H}" stroke="#1d4f5d" stroke-width="3"/>`;
    st.slice(0,k).forEach((m,i)=>{const y=50+i*40,r=m[0]==='→',x1=r?60:340,x2=r?332:68;
      s+=`<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y+18}" stroke="${i<3?'#3fd0e0':'#ffd23f'}" stroke-width="2.5"/><polygon points="${r?`${x2},${y+18} ${x2-9},${y+11} ${x2-6},${y+21}`:`${x2},${y+18} ${x2+9},${y+11} ${x2+6},${y+21}`}" fill="${i<3?'#3fd0e0':'#ffd23f'}"/><text x="200" y="${y+4}" fill="#e9f7f8" text-anchor="middle" font-size="13" font-family="IBM Plex Mono">${m[1]} ${m[2]}</text>`});
    el.querySelector('svg').innerHTML=s;el.querySelector('.d').textContent=k?st[k-1][3]:'Tap “Next message” to start.'};
  el.onclick=e=>{const a=e.target.dataset.a;if(a==='n')k=Math.min(st.length,k+1);if(a==='r')k=0;draw()};
  draw();
};

/* 6. Switch MAC learning */
D.switchlearn=el=>{
  const P={A:['Fa0/1','aaaa.aaaa.0001'],B:['Fa0/2','bbbb.bbbb.0002'],C:['Fa0/3','cccc.cccc.0003'],D:['Fa0/4','dddd.dddd.0004']};
  let tbl={},log='Pick a sender and a receiver, then send a frame.';
  el.innerHTML=`<h4>Watch a switch learn</h4><div class="row"><label>From <select class="f"></select></label><label>To <select class="t"></select></label><button class="btn" data-a="s">Send frame</button><button class="btn g" data-a="c">Clear table</button></div>
  <svg viewBox="0 0 400 200" role="img" aria-label="Switch with four PCs"></svg><p class="lg"></p><pre class="mt"></pre>`;
  const opts=k=>Object.keys(P).map(x=>`<option${x===k?' selected':''}>${x}</option>`).join('');
  el.querySelector('.f').innerHTML=opts('A');el.querySelector('.t').innerHTML=opts('C')+'<option value="BC">Broadcast</option>';
  for(const s of el.querySelectorAll('select'))s.style.cssText='font:16px IBM Plex Sans;min-height:44px;background:#0a2129;color:#e9f7f8;border:1px solid #1d4f5d;border-radius:8px;margin:0 6px';
  let hot=[],src=null;
  const draw=()=>{const pos={A:[50,40],B:[350,40],C:[50,165],D:[350,165]};
    let s=`<rect x="150" y="80" width="100" height="40" rx="6" fill="#1b8fa0"/><text x="200" y="105" text-anchor="middle" fill="#06222a" font-size="15" font-weight="700">SW1</text>`;
    for(const k in P){const [x,y]=pos[k];const on=hot.includes(k),sr=src===k;
      s+=`<line x1="${x}" y1="${y}" x2="200" y2="100" stroke="${sr?'#ffd23f':on?'#3fd0e0':'#1d4f5d'}" stroke-width="${on||sr?5:3}"/>`}
    for(const k in P){const [x,y]=pos[k];s+=`<rect x="${x-26}" y="${y-18}" width="52" height="36" rx="5" fill="#2a6475"/><text x="${x}" y="${y+6}" text-anchor="middle" fill="#e9f7f8" font-size="16">PC ${k}</text><text x="${x}" y="${y+(y<100?34:-24)}" text-anchor="middle" fill="#9cc3c9" font-size="11">${P[k][0]}</text>`}
    el.querySelector('svg').innerHTML=s;el.querySelector('.lg').textContent=log;
    el.querySelector('.mt').textContent='MAC address table\nMac Address      Port\n'+(Object.keys(tbl).length?Object.entries(tbl).map(([m,p])=>`${m}   ${p}`).join('\n'):'(empty)')};
  el.onclick=e=>{const a=e.target.dataset.a;if(!a)return;
    if(a==='c'){tbl={};hot=[];src=null;log='Table cleared. Every destination is unknown again.'}
    if(a==='s'){const f=el.querySelector('.f').value,t=el.querySelector('.t').value;
      if(f===t){log='Pick two different PCs.';return draw()}
      const learned=!tbl[P[f][1]];tbl[P[f][1]]=P[f][0];src=f;
      let act;if(t==='BC'){hot=Object.keys(P).filter(k=>k!==f);act='A broadcast (FFFF.FFFF.FFFF) is always flooded out every port except the one it came in on.'}
      else if(tbl[P[t][1]]){hot=[t];act=`${P[t][1]} is in the table on ${P[t][0]}, so the frame goes out that port only (forwarded).`}
      else{hot=Object.keys(P).filter(k=>k!==f);act=`${P[t][1]} is not in the table yet, so the switch floods the frame out every other port. Only PC ${t} keeps it.`}
      log=`${learned?`Learned ${P[f][1]} on ${P[f][0]} from the source address. `:''}${act}`}
    draw()};
  draw();
};

/* 7. Same subnet or gateway? */
D.gateway=el=>{
  el.innerHTML=`<h4>Local or remote?</h4><p class="sub" style="margin:0">PC1 is 192.168.1.20/24 with gateway 192.168.1.1. Type a destination and see what PC1 does first.</p>
  <input type="text" value="192.168.1.50" aria-label="Destination address" style="margin-top:8px"><ol class="st"></ol>`;
  const inp=el.querySelector('input');
  const draw=()=>{const n=S().ipN(inp.value.trim()),me=S().ipN('192.168.1.20'),m=0xFFFFFF00;
    if(n==null){el.querySelector('.st').innerHTML='<li>Enter an IPv4 address.</li>';return}
    const local=((n&m)>>>0)===((me&m)>>>0);
    el.querySelector('.st').innerHTML=[`AND the destination with the mask: ${S().ipS((n&m)>>>0)}. My network is 192.168.1.0.`,
      local?'Same network: deliver directly.':'Different network: send it to my default gateway.',
      local?`ARP: “Who has ${inp.value.trim()}? Tell 192.168.1.20.” The owner replies with its MAC.`:'ARP: “Who has 192.168.1.1?” The router replies with its MAC (if not already in the ARP cache).',
      local?`Frame: destination MAC = ${inp.value.trim()}'s MAC. Packet: destination IP = ${inp.value.trim()}.`:`Frame: destination MAC = the router's MAC. Packet: destination IP = ${inp.value.trim()} (unchanged). The router takes it from there.`].map(x=>`<li>${esc(x)}</li>`).join('')};
  inp.oninput=draw;draw();
};

/* 8. Subnetting drill with typed answers */
D.drill=el=>{
  let q,n=0,right=0,t0;
  const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
  el.innerHTML=`<h4>Subnetting drill</h4><p class="mono q" style="font-size:20px;margin:4px 0"></p>
  <div class="grid2"><label class="cell"><small>Network address</small><input type="text" data-k="net" inputmode="decimal"></label><label class="cell"><small>Broadcast address</small><input type="text" data-k="bc" inputmode="decimal"></label><label class="cell"><small>Usable hosts</small><input type="text" data-k="h" inputmode="numeric"></label></div>
  <div class="row" style="margin-top:10px"><button class="btn" data-a="c">Check</button><button class="btn g" data-a="n">New question</button></div><p class="r" style="margin:10px 0 0"></p>`;
  for(const i of el.querySelectorAll('input'))i.style.maxWidth='100%';
  const make=()=>{const p=ri(17,30);const a=[pick([10,172,192]),0,0,0];if(a[0]===172)a[1]=ri(16,31);else if(a[0]===192)a[1]=168;else a[1]=ri(0,255);a[2]=ri(0,255);a[3]=ri(1,254);
    const ip=S().ipN(a.join('.')),m=(0xFFFFFFFF<<(32-p))>>>0,net=(ip&m)>>>0,bc=(net|(~m>>>0))>>>0;
    q={s:`${a.join('.')}/${p}`,net:S().ipS(net),bc:S().ipS(bc),h:String(2**(32-p)-2),p,m:S().ipS(m)};
    el.querySelector('.q').textContent=q.s;el.querySelectorAll('input').forEach(i=>{i.value='';i.style.borderColor=''});el.querySelector('.r').textContent=n?`Score ${right}/${n}`:'';t0=Date.now()};
  function pick(a){return a[Math.floor(Math.random()*a.length)]}
  el.onclick=e=>{const a=e.target.dataset.a;if(a==='n')make();if(a==='c'){let ok=0;el.querySelectorAll('input').forEach(i=>{const g=i.value.trim()===q[i.dataset.k];i.style.borderColor=g?'#3fd0e0':'#ff4f8b';ok+=g});
    n++;if(ok===3)right++;const sec=Math.round((Date.now()-t0)/1000);
    el.querySelector('.r').innerHTML=ok===3?`<b style="color:var(--aq)">All correct</b> in ${sec}s. Score ${right}/${n}.`:`Answer: network <b>${q.net}</b>, broadcast <b>${q.bc}</b>, ${q.h} hosts (mask ${q.m}, block ${256-+q.m.split('.')[Math.floor((q.p-1)/8)]} in octet ${Math.floor((q.p-1)/8)+1}). Score ${right}/${n}.`}};
  el.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();el.querySelector('[data-a=c]').click()}});
  make();
};

window.Demos=D;
})();
