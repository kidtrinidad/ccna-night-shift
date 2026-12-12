{
const UNITS=[
 {id:'u0',title:'Unit 0: Refresher',sub:'A fast, deeper pass over the NetAcad basics you finished: networks, devices, the CLI, models and IP. Already solid? Take the test-out.',lessons:[
   ['u0-1','How networks are built',25],['u0-2','Talking to Cisco devices',30],['u0-3','Models, protocols and how data moves',30],['u0-4','IP addressing basics',30]],test:'u0-test'},
 {id:'u1',title:'Unit 1: Network infrastructure and connectivity',sub:'25% of the v2.0 exam. Cabling and Ethernet, subnetting, IPv6, TCP and UDP, and how real networks are laid out.',lessons:[
   ['u1-1','The physical layer and Ethernet',30],['u1-2','Subnetting IPv4 for real',40],['u1-3','IPv6 addressing',35],['u1-4','TCP, UDP and the applications on top',25],['u1-5','Network designs, wireless and virtualization',30]]},
 {id:'u2',title:'Unit 2: Switching and network access',sub:'25%. VLANs, trunks, spanning tree, EtherChannel, wireless LAN controllers.',soon:true},
 {id:'u3',title:'Unit 3: IP routing',sub:'20%. Routing tables, static routes, OSPF, first-hop redundancy.',soon:true},
 {id:'u4',title:'Unit 4: Network services and security',sub:'20%. NAT, DHCP, DNS, NTP, QoS, ACLs, port security, VPNs.',soon:true},
 {id:'u5',title:'Unit 5: AI, network operations and management',sub:'10%. SNMP, syslog, Ansible, REST APIs, controllers and AI-assisted operations.',soon:true}
];
const LESSON={};UNITS.forEach(u=>(u.lessons||[]).forEach(([id,t,m],i)=>LESSON[id]={id,t,m,u,i}));

const KEY='ccna-course-v1';
let P={done:{},test:{}};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&s.done)P=s}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const V=document.getElementById('view');

const unitDone=u=>!u.soon&&(u.lessons.every(l=>P.done[l[0]])||(u.test&&P.test[u.test]>=80));
const nextLesson=()=>{for(const u of UNITS){if(u.soon)continue;if(u.test&&P.test[u.test]>=80)continue;for(const l of u.lessons)if(!P.done[l[0]])return l[0]}return null};

function home(){
  const nx=nextLesson();const tot=Object.keys(LESSON).length,dn=Object.keys(LESSON).filter(k=>P.done[k]).length;
  V.innerHTML=`<section class="hero"><h1>Learn the network, then pass the exam</h1>
  <p>A course for CCNA 200-301 v2.0. Each lesson teaches the why behind the commands, with diagrams you can play with, a Cisco command line you can type into on your phone, and a Packet Tracer lab for your PC. Finish a unit to unlock its practice shift in the game.</p>
  <div class="row" style="margin-top:16px">${nx?`<a class="btn y" href="#l-${nx}">${dn?'Continue':'Start'}: ${esc(LESSON[nx].t)}</a>`:''}<a class="btn g" href="game.html">Exam practice game</a></div>
  <div class="pbar"><i style="width:${100*dn/tot}%"></i></div><p class="sub">${dn} of ${tot} lessons done so far. Progress is saved on this device.</p></section>`+
  UNITS.map(u=>{
    if(u.soon)return `<section class="unit soon"><h2>${esc(u.title)}</h2><p class="meta">${esc(u.sub)}</p><p class="sub" style="margin:8px 0 0">Coming next.</p></section>`;
    const d=unitDone(u);
    return `<section class="unit" id="${u.id}"><h2>${esc(u.title)}</h2><p class="meta">${esc(u.sub)}</p>
    <ul class="ls">${u.lessons.map(([id,t,m],i)=>`<li><a href="#l-${id}"><i class="${P.done[id]?'d':''}">${P.done[id]?'✓':i+1}</i><span>${esc(t)}</span><small>${m} min</small></a></li>`).join('')}
    ${u.test?`<li><a href="#q-${u.test}"><i class="${P.test[u.test]>=80?'d':''}">${P.test[u.test]>=80?'✓':'T'}</i><span>Test out of this unit${P.test[u.test]!=null?` (best ${P.test[u.test]}%)`:''}</span><small>10 min</small></a></li>`:''}</ul>
    <div class="row" style="margin-top:14px">${d?`<a class="btn" href="game.html#unit-${u.id}">Play the ${u.id==='u0'?'Unit 0':'Unit '+u.id.slice(1)} shift</a>`:`<span class="btn lock" aria-disabled="true">Unit shift unlocks when the unit is done</span>`}</div></section>`}).join('')+
  `<p class="sub" style="margin-top:30px">Content is original and written for this course, following Cisco's public v2.0 exam topics. Packet Tracer is Cisco's free simulator, available through your NetAcad account.</p>`;
}

async function lesson(id){
  const L=LESSON[id];if(!L)return home();
  V.innerHTML='<p class="sub" style="padding:40px 0">Loading lesson…</p>';
  let html;
  try{const r=await fetch(`lessons/${id}.html`,{cache:'no-cache'});if(!r.ok)throw 0;html=await r.text()}
  catch(e){V.innerHTML='<p style="padding:40px 0">This lesson could not load. Check your connection and try again.</p>';return}
  const u=L.u,nxt=u.lessons[L.i+1];
  V.innerHTML=`<p class="crumb"><a href="#home">Units</a> · ${esc(u.title)} · Lesson ${L.i+1} of ${u.lessons.length} · about ${L.m} minutes</p><article class="lesson">${html}</article>
  <div class="done-bar"><p style="margin-top:0"><b>${P.done[id]?'You finished this lesson.':'Finish the knowledge checks above to complete this lesson.'}</b> <span class="sub kcs"></span></p>
  <div class="row"><button class="btn" id="mk" ${P.done[id]?'':'disabled'}>${P.done[id]?'Completed ✓':'Mark lesson complete'}</button>
  ${nxt?`<a class="btn g" href="#l-${nxt[0]}">Next: ${esc(nxt[1])}</a>`:`<a class="btn g" href="#home">Back to units</a>`}</div></div>`;
  wire(V,()=>{const k=[...V.querySelectorAll('.kc')];const ok=k.filter(x=>x.dataset.ok).length;V.querySelector('.kcs').textContent=`${ok} of ${k.length} checks correct.`;
    if(ok===k.length&&!P.done[id]){V.querySelector('#mk').disabled=false}});
  V.querySelector('#mk').onclick=()=>{P.done[id]=1;save();const b=V.querySelector('#mk');b.textContent='Completed ✓';b.disabled=true;
    const msg=unitDone(u)?` Unit complete: its game shift is unlocked on the Units page.`:'';V.querySelector('.done-bar b').textContent='You finished this lesson.'+msg};
  window.scrollTo(0,0);
}

function wire(root,onkc){
  root.querySelectorAll('[data-demo]').forEach(el=>{const f=window.Demos[el.dataset.demo];el.classList.add('demo');if(f)try{f(el)}catch(e){el.textContent='This demo failed to load.'}});
  root.querySelectorAll('[data-lab]').forEach(el=>{const lab=LABS[el.dataset.lab];if(lab)window.IOSSim.mount(el,lab)});
  root.querySelectorAll('.kc').forEach((k,ki)=>{
    const ans=+k.dataset.a;const ol=k.querySelector('ol');const opts=[...ol.children].map(li=>li.innerHTML);
    const box=document.createElement('div');box.className='o';
    box.innerHTML=opts.map((o,i)=>`<button class="op" data-i="${i}">${o}</button>`).join('');ol.replaceWith(box);
    if(!k.querySelector('.lab')){const t=document.createElement('p');t.className='lab';t.textContent='Check yourself';k.prepend(t)}
    box.onclick=e=>{const b=e.target.closest('.op');if(!b||b.disabled)return;const i=+b.dataset.i;
      if(i===ans){b.classList.add('ok');k.classList.add('done');k.dataset.ok=1;box.querySelectorAll('.op').forEach(x=>x.disabled=true)}
      else{b.classList.add('bad');b.disabled=true;k.classList.add('done');k.querySelector('.why').dataset.tried=1}
      onkc&&onkc()};
  });
  onkc&&onkc();
}

/* ---------- test-out quiz ---------- */
const QUIZ={'u0-test':[
 ['Which device connects different IP networks and forwards packets between them?',['A switch','A router','An access point','A hub'],1,'Routers work at Layer 3 and join networks. Switches join devices within one LAN.'],
 ['A PC has 192.168.5.40/24. Which address is on the same network?',['192.168.6.40','192.168.5.200','192.168.50.4','10.192.168.5'],1,'/24 means the first three octets are the network: 192.168.5.'],
 ['What does a host use its default gateway for?',['Reaching devices on other networks','Getting an IP address','Resolving names','Reaching hosts in its own subnet'],0,'Traffic for other networks goes to the gateway (router). DHCP gives addresses; DNS resolves names.'],
 ['Which IOS prompt shows global configuration mode?',['Switch>','Switch#','Switch(config)#','Switch(config-if)#'],2,'> user EXEC, # privileged EXEC, (config)# global config, (config-if)# interface config.'],
 ['Which command saves the running configuration so it survives a reboot?',['copy running-config startup-config','save config','show running-config','reload'],0,'The running config is in RAM. Copy it to startup-config in NVRAM (or use write memory).'],
 ['At which OSI layer do MAC addresses work?',['Layer 1','Layer 2','Layer 3','Layer 4'],1,'Data link (Layer 2). IP addresses are Layer 3; ports are Layer 4.'],
 ['Which protocol finds the MAC address for a known IPv4 address?',['DNS','DHCP','ARP','ICMP'],2,'ARP maps IPv4 to MAC on the local network.'],
 ['What is 11000000 in decimal?',['128','192','224','160'],1,'128 + 64 = 192.'],
 ['Which is a private IPv4 address?',['172.20.1.1','8.8.8.8','172.32.1.1','200.10.1.1'],0,'Private ranges: 10/8, 172.16.0.0 to 172.31.255.255, 192.168/16.'],
 ['Which statement about the switch’s VLAN 1 interface (SVI) is true?',['It forwards user traffic between VLANs','It gives the switch an IP address for remote management','It is up by default on every switch with an address','It replaces the default gateway'],1,'A Layer 2 switch only needs an IP for management, on an SVI such as interface vlan 1, plus ip default-gateway.'],
 ['Which line commands make the console ask for a password?',['password cisco, then login','enable secret cisco','login, then exit','service password-encryption'],0,'Set password and then login on line con 0. Without login, the password is never checked.'],
 ['What is the PDU name at the transport layer when using TCP?',['Frame','Packet','Segment','Bit'],2,'Data, segment (L4), packet (L3), frame (L2), bits (L1).'],
 ['Which protocol automatically gives hosts an IP address, mask, gateway and DNS server?',['DNS','DHCP','HTTP','FTP'],1,'DHCP (Discover, Offer, Request, Acknowledge).'],
 ['How many bits are in an IPv6 address?',['32','48','64','128'],3,'IPv6 is 128 bits, written as 8 groups of 4 hex digits.'],
 ['In Packet Tracer, which mode lets you watch packets move step by step?',['Realtime mode','Simulation mode','Logical view','Physical view'],1,'Simulation mode shows each PDU, layer by layer.']
]};
function quiz(id){
  const Q=QUIZ[id];if(!Q)return home();
  V.innerHTML=`<p class="crumb"><a href="#home">Units</a> · Test out</p><section class="lesson quiz"><h1>Test out of Unit 0</h1><p class="lead">15 questions on the basics. Score 80% or more on your first try at each question and Unit 0 counts as complete, which unlocks its game shift. Miss a few and the explanations show you which lesson to revisit.</p>
  ${Q.map((q,i)=>`<div class="kc" data-a="${q[2]}"><p class="lab">Question ${i+1}</p><p>${esc(q[0])}</p><ol>${q[1].map(o=>`<li>${esc(o)}</li>`).join('')}</ol><p class="why">${esc(q[3])}</p></div>`).join('')}
  <div class="done-bar"><p class="score">–</p><p class="sub res">Answer every question to see your score.</p><a class="btn g" href="#home">Back to units</a></div></section>`;
  wire(V,()=>{const k=[...V.querySelectorAll('.kc')];const ans=k.filter(x=>x.classList.contains('done'));
    if(ans.length<k.length)return;const first=k.filter(x=>x.dataset.ok&&!x.querySelector('.why').dataset.tried).length;
    const pct=Math.round(100*first/k.length);P.test[id]=Math.max(P.test[id]||0,pct);save();
    V.querySelector('.score').textContent=pct+'%';V.querySelector('.res').textContent=pct>=80?'Passed. Unit 0 is complete and its game shift is unlocked. Head into Unit 1.':'Not yet. Work through the Unit 0 lessons, then try again.'});
  window.scrollTo(0,0);
}

/* ---------- command-line labs ---------- */
const sw24=[['Vlan1','0cd9.9612.0001']].concat(Array.from({length:4},(_,i)=>[`FastEthernet0/${i+1}`,`0cd9.9612.00${(i+2).toString(16).padStart(2,'0')}`]));
const r2=[['GigabitEthernet0/0','0050.56a1.0a01'],['GigabitEthernet0/1','0050.56a1.0a02'],['Loopback0','0050.56a1.0a03']];
const LABS={
 'u0-switch':{title:'Lab: secure a new switch',device:'switch',hostname:'Switch',interfaces:sw24,connected:['FastEthernet0/1'],hosts:['192.168.1.1','192.168.1.10'],
  intro:'A brand-new switch, straight out of the box. Configure it so it is safe to plug into the office network. Tasks tick off as you go.',
  tasks:[
   {t:'Enter privileged EXEC mode (enable)',ok:d=>d.mode!=='user'},
   {t:'Name the switch S1',ok:d=>d.hostname==='S1'},
   {t:'Protect privileged mode with enable secret class',ok:d=>d.secret==='class'},
   {t:'Console: password cisco, and make it ask for it (login)',ok:d=>d.lines.con.pw==='cisco'&&d.lines.con.login},
   {t:'Remote lines (vty 0 4): password cisco and login',ok:d=>d.lines.vty.pw==='cisco'&&d.lines.vty.login},
   {t:'Encrypt plain-text passwords in the config',ok:d=>d.encrypt},
   {t:'Add a banner: Authorized access only',ok:d=>d.motd!=null&&/authorized access only/i.test(d.motd)},
   {t:'Give interface vlan 1 the address 192.168.1.2 255.255.255.0 and bring it up',ok:d=>d.ifs.Vlan1.ip==='192.168.1.2'&&d.ifs.Vlan1.mask==='255.255.255.0'&&!d.ifs.Vlan1.shut},
   {t:'Set the default gateway to 192.168.1.1',ok:d=>d.gw==='192.168.1.1'},
   {t:'Ping the gateway 192.168.1.1 successfully',ok:d=>d.history.some(h=>/^pi\S*\s+192\.168\.1\.1$/i.test(h))&&d.ifs.Vlan1.ip&&!d.ifs.Vlan1.shut},
   {t:'Save the configuration',ok:d=>!!d.startup&&d.startup===d.run()}],
  solution:['enable','configure terminal','hostname S1','enable secret class','line console 0',' password cisco',' login','line vty 0 4',' password cisco',' login','exit','service password-encryption','banner motd #Authorized access only#','interface vlan 1',' ip address 192.168.1.2 255.255.255.0',' no shutdown','exit','ip default-gateway 192.168.1.1','end','ping 192.168.1.1','copy running-config startup-config']},
 'u0-explore':{title:'Warm-up: find your way around',device:'router',hostname:'Router',interfaces:r2,connected:[],
  intro:'Just explore. Try ?, then enable, then show commands. Use Tab to finish words and the ↑ key to repeat.',
  tasks:[{t:'List the commands available with ?',ok:d=>d.helped||d.history.length>0},{t:'Move to privileged EXEC (prompt ends in #)',ok:d=>d.mode!=='user'},{t:'Show the software version (show version)',ok:d=>d.history.some(h=>/^sh\S*\s+ver/i.test(h))},{t:'Show the interface summary (show ip interface brief)',ok:d=>d.history.some(h=>/^sh\S*\s+ip\s+int\S*\s+br/i.test(h))},{t:'Enter global configuration mode and leave again with end',ok:d=>d.history.some(h=>/^conf/i.test(h))&&d.mode==='priv'}],
  solution:['?','enable','show version','show ip interface brief','configure terminal','end']},
 'u0-ip':{title:'Lab: first addresses on a router',device:'router',hostname:'R1',interfaces:r2,connected:['GigabitEthernet0/0','GigabitEthernet0/1'],hosts:['192.168.10.50','10.0.0.20'],
  intro:'R1 connects two LANs. G0/0 is 192.168.10.0/24 and G0/1 is 10.0.0.0/8 (classful default mask). Router interfaces start shut down.',
  tasks:[
   {t:'Give G0/0 the first usable address of 192.168.10.0/24 and enable it',ok:d=>{const i=d.ifs['GigabitEthernet0/0'];return i.ip==='192.168.10.1'&&i.mask==='255.255.255.0'&&!i.shut}},
   {t:'Give G0/1 the first usable address of 10.0.0.0 with its default class A mask, and enable it',ok:d=>{const i=d.ifs['GigabitEthernet0/1'];return i.ip==='10.0.0.1'&&i.mask==='255.0.0.0'&&!i.shut}},
   {t:'Confirm both are up/up with show ip interface brief',ok:d=>d.history.some(h=>/sh\S*\s+ip\s+int\S*\s+br/i.test(h))&&!d.ifs['GigabitEthernet0/0'].shut&&!d.ifs['GigabitEthernet0/1'].shut},
   {t:'Ping 192.168.10.50 and 10.0.0.20',ok:d=>['192.168.10.50','10.0.0.20'].every(a=>d.history.some(h=>/^(do\s+)?pi/i.test(h)&&h.endsWith(a)))}],
  solution:['enable','configure terminal','interface g0/0',' ip address 192.168.10.1 255.255.255.0',' no shutdown','interface g0/1',' ip address 10.0.0.1 255.0.0.0',' no shutdown','end','show ip interface brief','ping 192.168.10.50','ping 10.0.0.20']},
 'u1-ifaces':{title:'Lab: bring up router interfaces',device:'router',hostname:'R1',interfaces:r2,connected:['GigabitEthernet0/0','GigabitEthernet0/1'],hosts:['10.1.1.10','10.1.2.10'],
  intro:'R1 has cables plugged into G0/0 (to the office switch) and G0/1 (to the lab switch). Router ports are shut down by default.',
  tasks:[
   {t:'Check the starting state with show ip interface brief',ok:d=>d.history.some(h=>/^(do\s+)?sh\S*\s+ip\s+int\S*\s+br/i.test(h))},
   {t:'G0/0: description To-Office-SW, address 10.1.1.1/24, enabled',ok:d=>{const i=d.ifs['GigabitEthernet0/0'];return /office/i.test(i.desc)&&i.ip==='10.1.1.1'&&i.mask==='255.255.255.0'&&!i.shut}},
   {t:'G0/1: description To-Lab-SW, address 10.1.2.1/24, enabled',ok:d=>{const i=d.ifs['GigabitEthernet0/1'];return /lab/i.test(i.desc)&&i.ip==='10.1.2.1'&&i.mask==='255.255.255.0'&&!i.shut}},
   {t:'Loopback0: 1.1.1.1/32 (mask 255.255.255.255)',ok:d=>{const i=d.ifs.Loopback0;return i.ip==='1.1.1.1'&&i.mask==='255.255.255.255'}},
   {t:'Verify both links show up/up, and ping 10.1.1.10 and 10.1.2.10',ok:d=>['10.1.1.10','10.1.2.10'].every(a=>d.history.some(h=>new RegExp('ping\\s+'+a.replace(/\./g,'\\.')+'$','i').test(h)))&&!d.ifs['GigabitEthernet0/0'].shut&&!d.ifs['GigabitEthernet0/1'].shut},
   {t:'Look at the details of G0/0 (show interfaces g0/0)',ok:d=>d.history.some(h=>/sh\S*\s+int\S*\s+g\S*0\/0/i.test(h))},
   {t:'Save the configuration',ok:d=>!!d.startup&&d.startup===d.run()}],
  solution:['enable','show ip interface brief','configure terminal','interface g0/0',' description To-Office-SW',' ip address 10.1.1.1 255.255.255.0',' no shutdown','interface g0/1',' description To-Lab-SW',' ip address 10.1.2.1 255.255.255.0',' no shutdown','interface loopback0',' ip address 1.1.1.1 255.255.255.255','end','show ip interface brief','ping 10.1.1.10','ping 10.1.2.10','show interfaces g0/0','copy running-config startup-config']},
 'u1-subnet':{title:'Lab: address a branch from your subnet plan',device:'router',hostname:'BR1',interfaces:[['GigabitEthernet0/0','0050.56a1.0b01'],['GigabitEthernet0/1','0050.56a1.0b02'],['GigabitEthernet0/2','0050.56a1.0b03']],connected:['GigabitEthernet0/0','GigabitEthernet0/1','GigabitEthernet0/2'],hosts:['172.16.10.100','172.16.10.200','172.16.10.230'],
  intro:'You were given 172.16.10.0/24 for a branch. The VLSM plan from the lesson: Staff 100 hosts, Guests 50 hosts, WAN link 2 hosts. Give each router port the FIRST usable address of its subnet.',
  tasks:[
   {t:'G0/0 (Staff, 100 hosts): 172.16.10.0/25 → first usable address, mask 255.255.255.128',ok:d=>{const i=d.ifs['GigabitEthernet0/0'];return i.ip==='172.16.10.1'&&i.mask==='255.255.255.128'&&!i.shut}},
   {t:'G0/1 (Guests, 50 hosts): the next block, /26 → first usable, enabled',ok:d=>{const i=d.ifs['GigabitEthernet0/1'];return i.ip==='172.16.10.129'&&i.mask==='255.255.255.192'&&!i.shut}},
   {t:'G0/2 (WAN, 2 hosts): the next block after Guests at /30 → first usable, enabled',ok:d=>{const i=d.ifs['GigabitEthernet0/2'];return i.ip==='172.16.10.193'&&i.mask==='255.255.255.252'&&!i.shut}},
   {t:'Ping a staff PC at 172.16.10.100 and a guest at 172.16.10.200',ok:d=>['172.16.10.100','172.16.10.200'].every(a=>d.history.some(h=>h.endsWith(a)&&/^(do\s+)?pi/i.test(h)))},
   {t:'Save the configuration',ok:d=>!!d.startup&&d.startup===d.run()}],
  solution:['enable','configure terminal','interface g0/0',' ip address 172.16.10.1 255.255.255.128',' no shutdown','interface g0/1',' ip address 172.16.10.129 255.255.255.192',' no shutdown','interface g0/2',' ip address 172.16.10.193 255.255.255.252',' no shutdown','end','ping 172.16.10.100','ping 172.16.10.200','write memory']},
 'u1-v6':{title:'Lab: turn on IPv6',device:'router',hostname:'R1',interfaces:r2,connected:['GigabitEthernet0/0','GigabitEthernet0/1'],hosts6:['2001:db8:acad:1::10','2001:db8:acad:2::10'],
  intro:'R1 already routes IPv4. Add IPv6 so PCs on both LANs can use SLAAC. LAN 1 prefix 2001:db8:acad:1::/64, LAN 2 prefix 2001:db8:acad:2::/64.',
  tasks:[
   {t:'Let the router forward IPv6 and send RAs (ipv6 unicast-routing)',ok:d=>d.v6routing},
   {t:'G0/0: 2001:db8:acad:1::1/64, enabled',ok:d=>{const i=d.ifs['GigabitEthernet0/0'];return i.v6.includes('2001:DB8:ACAD:1::1/64')&&!i.shut}},
   {t:'G0/0: set the link-local address to fe80::1',ok:d=>/^fe80::1$/i.test(d.ifs['GigabitEthernet0/0'].ll||'')},
   {t:'G0/1: build the address from the MAC with EUI-64 in 2001:db8:acad:2::/64, enabled',ok:d=>{const i=d.ifs['GigabitEthernet0/1'];return i.eui&&i.v6.some(a=>a.startsWith('2001:DB8:ACAD:2:'))&&!i.shut}},
   {t:'Check with show ipv6 interface brief',ok:d=>d.history.some(h=>/sh\S*\s+ipv6\s+int\S*\s+br/i.test(h))},
   {t:'Ping 2001:db8:acad:1::10 and 2001:db8:acad:2::10',ok:d=>['1','2'].every(n=>d.history.some(h=>new RegExp(`ping\\s+2001:db8:acad:${n}::10$`,'i').test(h)))&&d.v6routing}],
  solution:['enable','configure terminal','ipv6 unicast-routing','interface g0/0',' ipv6 address 2001:db8:acad:1::1/64',' ipv6 address fe80::1 link-local',' no shutdown','interface g0/1',' ipv6 address 2001:db8:acad:2::/64 eui-64',' no shutdown','end','show ipv6 interface brief','ping 2001:db8:acad:1::10','ping 2001:db8:acad:2::10']}
};
window.LABS=LABS;

function route(){
  const h=location.hash.slice(1)||'home';
  if(h.startsWith('l-'))return lesson(h.slice(2));
  if(h.startsWith('q-'))return quiz(h.slice(2));
  if(UNITS.some(u=>u.id===h)){home();const el=document.getElementById(h);if(el)el.scrollIntoView();return}
  home();window.scrollTo(0,0);
}
addEventListener('hashchange',route);route();
}
