/*******************************
  Student-Teacher Portal JS
  Data stored in localStorage
********************************/

/* Data shapes:
 users: [{ name, email, pass, role: 'student'|'teacher', roll?, mobile?, info:{father,mother,address} }]
 marks: [ { studentEmail, subject, marks } ]
 attendance: [ { studentEmail, date (YYYY-MM-DD), subject, status: 'present'|'absent' } ]
 loggedInUser: { ...user } stored on login
*/

// ---------- Utilities ----------
function goto(path){ location.href = path; }
function alertOk(msg){ alert(msg); }

// ---------- AUTH: Signup ----------
function signupUser(){
  const role = document.getElementById('signupRole').value;
  const name = document.getElementById('signupName').value.trim();
  const father = document.getElementById('signupFather').value.trim();
  const mother = document.getElementById('signupMother').value.trim();
  const roll = document.getElementById('signupRoll').value.trim();
  const mobile = document.getElementById('signupMobile').value.trim();
  const address = document.getElementById('signupAddress').value.trim();
  const email = document.getElementById('signupEmail').value.trim();
  const pass = document.getElementById('signupPass').value.trim();

  if (!role || !name || !email || !pass) return alert('Please fill required fields (role, name, email, password)');
  if (!email.endsWith('@gmail.com')) return alert('Only @gmail.com allowed');

  const users = JSON.parse(localStorage.getItem('users')||'[]');
  if (users.find(u=>u.email===email)) return alert('Email already registered');

  if (role==='student'){
    if (!roll) return alert('Roll number required for students');
    // ensure roll unique
    if (users.find(u=>u.roll && u.roll.toLowerCase()===roll.toLowerCase())) return alert('Roll number already used');
  }

  const userObj = {
    name, email, pass, role,
    roll: role==='student'?roll:'', mobile: mobile||'', info: { father: father||'', mother: mother||'', address: address||'' }
  };
  users.push(userObj);
  localStorage.setItem('users', JSON.stringify(users));
  alert('Signup successful — you can login now');
  location.href='index.html';
}

// ---------- AUTH: Login ----------
function loginUser(){
  const email = document.getElementById('loginEmail').value.trim();
  const pass = document.getElementById('loginPass').value.trim();
  const role = document.getElementById('loginRole').value;

  if (!email || !pass || !role) return alert('Fill all fields');
  if (!email.endsWith('@gmail.com')) return alert('Only @gmail.com allowed');

  const users = JSON.parse(localStorage.getItem('users')||'[]');
  const user = users.find(u=>u.email===email && u.pass===pass && u.role===role);
  if (!user) return alert('Invalid credentials or role');
  localStorage.setItem('loggedInUser', JSON.stringify(user));
  location.href='home.html';
}

function logoutUser(){
  localStorage.removeItem('loggedInUser');
  location.href='index.html';
}

// ---------- Helper getters ----------
function getUsers(){ return JSON.parse(localStorage.getItem('users')||'[]'); }
function saveUsers(u){ localStorage.setItem('users', JSON.stringify(u)); }

function getMarks(){ return JSON.parse(localStorage.getItem('marks')||'[]'); }
function saveMarks(m){ localStorage.setItem('marks', JSON.stringify(m)); }

function getAttendance(){ return JSON.parse(localStorage.getItem('attendance')||'[]'); }
function saveAttendance(a){ localStorage.setItem('attendance', JSON.stringify(a)); }

function getLogged(){ return JSON.parse(localStorage.getItem('loggedInUser')||'null'); }
function updateLogged(updatedUser){
  localStorage.setItem('loggedInUser', JSON.stringify(updatedUser));
  // also update users array
  const users = getUsers();
  const idx = users.findIndex(u=>u.email===updatedUser.email);
  if (idx!==-1) { users[idx]=updatedUser; saveUsers(users); }
}

/* ---- Search helpers ---- */
function findStudentByRollOrName(q){
  if (!q) return null;
  q = q.trim().toLowerCase();
  const students = getUsers().filter(u=>u.role==='student');
  return students.find(s => (s.roll && s.roll.toLowerCase()===q) || (s.name && s.name.toLowerCase().includes(q)));
}

// ---------- PROFILE: teacher search ----------
/* Profile functions for profile.html are inline in that page (calls to these) */
function getStudentByEmail(email){
  return getUsers().find(u=>u.email===email && u.role==='student');
}

// ---------- MARKS: Teacher actions ----------
function renderAllStudentsInMarks(){
  const tbody = document.querySelector('#marksTable tbody');
  tbody.innerHTML = '';
  const students = getUsers().filter(u=>u.role==='student');
  const marks = getMarks();

  students.forEach(st=>{
    const subs = ['Maths','English','Python','COA','Data Structure'];
    const values = subs.map(sub => {
      const m = marks.find(x=>x.studentEmail===st.email && x.subject===sub);
      return m?m.marks:'-';
    });
    const total = values.reduce((a,b)=> a + (b==='-'?0:Number(b)),0);
    const count = values.filter(v=>v!=='-').length;
    const perc = count?((total/(count*100))*100).toFixed(2)+'%':'-';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${st.name}</td>
      <td>${st.roll||''}</td>
      <td>${values[0]}</td><td>${values[1]}</td><td>${values[2]}</td><td>${values[3]}</td><td>${values[4]}</td>
      <td>${perc}</td>
      <td>
        <button class="btn" onclick="openMarkForm('${encodeURIComponent(st.email)}')">Edit</button>
        <button class="btn ghost" onclick="viewStudentMarks('${encodeURIComponent(st.email)}')">View</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function openMarkForm(emailEnc){
  const email = decodeURIComponent(emailEnc);
  document.getElementById('studentFound').innerHTML = `<div class="card" style="padding:10px">Editing marks for <b>${getStudentByEmail(email)?.name||email}</b> (<small>${getStudentByEmail(email)?.roll||''}</small>)</div>`;
  document.getElementById('markForm').style.display='block';
  document.getElementById('markForm').dataset.target = email;
}

function saveMark(){
  const target = document.getElementById('markForm').dataset.target;
  if (!target) return alert('Select a student first');
  const subject = document.getElementById('subjectSelect').value;
  const marksVal = Number(document.getElementById('markValue').value);
  if (isNaN(marksVal) || marksVal <0 || marksVal>100) return alert('Enter marks 0-100');

  const marks = getMarks();
  const idx = marks.findIndex(m=>m.studentEmail===target && m.subject===subject);
  if (idx!==-1) marks[idx].marks = marksVal; else marks.push({ studentEmail: target, subject, marks: marksVal });
  saveMarks(marks);
  alert('Saved mark');
  renderAllStudentsInMarks();
  document.getElementById('markValue').value='';
}

function viewStudentMarks(emailEnc){
  const email = decodeURIComponent(emailEnc);
  // show alert or a small popup — simpler: create a new window with student's marks summary
  const marks = getMarks().filter(m=>m.studentEmail===email);
  const subs = ['Maths','English','Python','COA','Data Structure'];
  let html = `<h3>Marks for ${getStudentByEmail(email)?.name}</h3><table border="1" cellpadding="6"><tr><th>Subject</th><th>Marks</th></tr>`;
  subs.forEach(s=>{ const m=marks.find(x=>x.subject===s); html += `<tr><td>${s}</td><td>${m?m.marks:'-'}</td></tr>` });
  const w = window.open('','_blank','width=500,height=500');
  w.document.write(html + '</table>');
  w.document.close();
}

// For student: render own marks
function renderMarksForStudent(email){
  const tbody = document.querySelector('#marksTable tbody');
  tbody.innerHTML='';
  const subs = ['Maths','English','Python','COA','Data Structure'];
  const marks = getMarks().filter(m=>m.studentEmail===email);
  const values = subs.map(s=> { const m = marks.find(x=>x.subject===s); return m?m.marks:'-'; });
  const total = values.reduce((a,b)=> a + (b==='-'?0:Number(b)),0);
  const count = values.filter(v=>v!=='-').length;
  const perc = count?((total/(count*100))*100).toFixed(2)+'%':'-';
  const tr = document.createElement('tr');
  tr.innerHTML = `<td colspan="2">${getStudentByEmail(email)?.name || 'You'}</td>
    <td>${values[0]}</td><td>${values[1]}</td><td>${values[2]}</td><td>${values[3]}</td><td>${values[4]}</td>
    <td>${perc}</td><td><button class="btn ghost" onclick="goto('profile.html')">Profile</button></td>`;
  tbody.appendChild(tr);
}

function searchStudentForMarks(){
  const q = document.getElementById('searchMark').value.trim();
  if (!q) return alert('Enter roll or name');
  const st = findStudentByRollOrName(q);
  if (!st) return alert('Not found');
  document.getElementById('studentFound').innerHTML = `<div class="card" style="padding:12px">Selected: <b>${st.name}</b> (${st.roll}) — ${st.email}</div>`;
  document.getElementById('markForm').style.display='block';
  document.getElementById('markForm').dataset.target = st.email;
}

function renderAllStudents(){
  const el = document.getElementById('searchResults');
  if (!el) return;
  el.innerHTML = '';
  const students = getUsers().filter(u=>u.role==='student');
  if (students.length===0) el.innerHTML='<p class="muted">No students</p>';
  students.forEach(s=>{
    const div = document.createElement('div');
    div.className = 'card';
    div.style.padding='10px'; div.style.marginTop='8px';
    div.innerHTML = `<b>${s.name}</b> — ${s.roll || ''} <div class="muted small">${s.email}</div>
      <div style="margin-top:8px">
        <button class="btn" onclick="openStudentEditor('${encodeURIComponent(s.email)}')">Edit</button>
        <button class="btn ghost" onclick="openMarkForm('${encodeURIComponent(s.email)}')">Marks</button>
        <button class="btn secondary" onclick="openAttendanceEditor('${encodeURIComponent(s.email)}')">Attendance</button>
      </div>`;
    el.appendChild(div);
  });
}

function openStudentEditor(emailEnc){
  const email = decodeURIComponent(emailEnc);
  // go to profile and prefill teacher search
  goto('profile.html');
  setTimeout(()=>{ // after page load
    const inp = document.getElementById('profSearch');
    if (inp) { inp.value = getStudentByEmail(email).roll || getStudentByEmail(email).name; profSearch(); }
  },300);
}

/* renderAllStudentsInMarks is invoked directly from marks page */

/* ---------- ATTENDANCE ---------- */
function renderAllStudentsAttendance(){
  // for teacher: show all attendance records in table
  const tbody = document.querySelector('#attTable tbody');
  tbody.innerHTML='';
  const att = getAttendance();
  const users = getUsers();
  if (att.length===0) { tbody.innerHTML='<tr><td colspan="6" class="muted">No records</td></tr>'; return; }
  att.forEach((a,i)=>{
    const st = users.find(u=>u.email===a.studentEmail);
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${st?.name||a.studentEmail}</td><td>${st?.roll||''}</td><td>${a.date}</td><td>${a.subject}</td><td>${a.status}</td>
      <td>
        <button class="btn" onclick="editAttendance(${i})">Edit</button>
        <button class="btn ghost" onclick="deleteAttendance(${i})">Delete</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

function renderAttendanceForStudent(email){
  const tbody = document.querySelector('#attTable tbody');
  tbody.innerHTML='';
  const att = getAttendance().filter(a=>a.studentEmail===email);
  if (att.length===0) { tbody.innerHTML='<tr><td colspan="6" class="muted">No attendance records</td></tr>'; return; }
  att.forEach((a,i)=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${getStudentByEmail(email)?.name||''}</td><td>${getStudentByEmail(email)?.roll||''}</td><td>${a.date}</td><td>${a.subject}</td><td>${a.status}</td><td>-</td>`;
    tbody.appendChild(tr);
  });
}

function searchStudentForAttendance(){
  const q = document.getElementById('searchAtt').value.trim();
  if (!q) return alert('Enter roll or name');
  const st = findStudentByRollOrName(q);
  if (!st) return alert('Not found');
  document.getElementById('attStudentFound').innerHTML = `<div class="card" style="padding:10px">Selected: <b>${st.name}</b> (${st.roll}) — ${st.email}</div>`;
  document.getElementById('attForm').style.display='block';
  document.getElementById('attForm').dataset.target = st.email;
}

function saveAttendance(){
  const target = document.getElementById('attForm').dataset.target;
  if (!target) return alert('Select student first');
  const date = document.getElementById('attDate').value;
  const subject = document.getElementById('attSubject').value;
  const status = document.getElementById('attStatus').value;
  if (!date || !subject) return alert('Select date and subject');
  const att = getAttendance();
  att.push({ studentEmail: target, date, subject, status });
  saveAttendance(att);
  alert('Attendance saved');
  renderAllStudentsAttendance();
}

function openAttendanceEditor(emailEnc){
  goto('attendance.html');
  setTimeout(()=>{ const q = getStudentByEmail(decodeURIComponent(emailEnc)).roll || ''; document.getElementById('searchAtt').value=q; searchStudentForAttendance(); },300);
}

function editAttendance(index){
  const att = getAttendance();
  const rec = att[index];
  const newStatus = prompt('Mark present or absent (present/absent):', rec.status);
  if (newStatus===null) return;
  if (newStatus!=='present' && newStatus!=='absent') return alert('Use present or absent');
  att[index].status = newStatus;
  saveAttendance(att);
  renderAllStudentsAttendance();
}

function deleteAttendance(index){
  if (!confirm('Delete this record?')) return;
  const att = getAttendance();
  att.splice(index,1);
  saveAttendance(att);
  renderAllStudentsAttendance();
}

/* ---------- Student view helpers ---------- */
function renderMarksForCurrentUser(){
  const user = getLogged();
  if (!user) return;
  const tbody = document.querySelector('#marksTable tbody');
  if (!tbody) return;
  tbody.innerHTML='';
  renderMarksForStudent(user.email);
}

function renderAttendanceForCurrentUser(){
  const user = getLogged();
  if (!user) return;
  const tbody = document.querySelector('#attTable tbody');
  if (!tbody) return;
  tbody.innerHTML='';
  renderAttendanceForStudent(user.email);
}

/* ---------- Page-level helpers to be invoked by pages ---------- */
window.signupUser = signupUser;
window.loginUser = loginUser;
window.logoutUser = logoutUser;
window.goto = goto;

/* expose functions used by pages via onclick attributes */
window.findStudentByRollOrName = findStudentByRollOrName;
window.renderAllStudentsInMarks = renderAllStudentsInMarks;
window.openMarkForm = openMarkForm;
window.saveMark = saveMark;
window.searchStudentForMarks = searchStudentForMarks;
window.viewStudentMarks = viewStudentMarks;
window.renderAllStudents = renderAllStudents;
window.openStudentEditor = openStudentEditor;

window.renderAllStudentsAttendance = renderAllStudentsAttendance;
window.searchStudentForAttendance = searchStudentForAttendance;
window.saveAttendance = saveAttendance;
window.openAttendanceEditor = openAttendanceEditor;
window.editAttendance = editAttendance;
window.deleteAttendance = deleteAttendance;

window.renderMarksForCurrentUser = renderMarksForCurrentUser;
window.renderAttendanceForCurrentUser = renderAttendanceForCurrentUser;

// Also expose profile helper used in profile.html
window.getStudentByEmail = getStudentByEmail;
window.profSearch = function(){ // used in profile.html when teacher searches
  const q = document.getElementById('profSearch').value.trim().toLowerCase();
  if (!q) return alert('Enter roll or name');
  const found = getUsers().find(u=>u.role==='student' && ((u.roll||'').toLowerCase()===q || (u.name||'').toLowerCase().includes(q)));
  if (!found) return alert('Student not found');
  // fill fields
  document.getElementById('pName').value = found.name||'';
  document.getElementById('pFather').value = found.info?.father||'';
  document.getElementById('pMother').value = found.info?.mother||'';
  document.getElementById('pRoll').value = found.roll||'';
  document.getElementById('pMobile').value = found.mobile||'';
  document.getElementById('pAddress').value = found.info?.address||'';
  document.getElementById('pEmail').value = found.email||'';
};
