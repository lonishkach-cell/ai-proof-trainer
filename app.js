let steps=[], currentProblem="", solutionSteps=[];
let currentUser="";

document.getElementById("file-input").addEventListener("change", e => {
  const file = e.target.files[0]; if(!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    document.getElementById("preview").src = e.target.result;
    document.getElementById("preview").style.display = "block";
    document.getElementById("btn-extract").style.display = "block";
  };
  reader.readAsDataURL(file);
});

async function login(){ 
  const u = document.getElementById("username").value.trim();
  const p = document.getElementById("password").value.trim();
  if(!u || !p) return alert("הזן שם משתמש וסיסמה");
  
  const res = await fetch("/login", {
    method: "POST", headers:{"Content-Type":"application/json"},
    body: JSON.stringify({username: u, password: p})
  });
  const data = await res.json();
  if(data.ok) {
    currentUser = u;
    document.getElementById("login-screen").style.display="none";
    document.getElementById("app-screen").style.display="";
  } else {
    document.getElementById("login-feedback").innerText = data.msg;
  }
}

async function register(){ 
  const u = document.getElementById("username").value.trim();
  const p = document.getElementById("password").value.trim();
  if(!u || !p) return alert("הזן שם משתמש וסיסמה");
  
  const res = await fetch("/register", {
    method: "POST", headers:{"Content-Type":"application/json"},
    body: JSON.stringify({username: u, password: p})
  });
  const data = await res.json();
  const feedback = document.getElementById("login-feedback");
  if(data.ok) {
    feedback.innerText = "נרשמת בהצלחה! לחץ על התחברות.";
    feedback.className = "mt-2 text-sm text-green-600";
  } else {
    feedback.innerText = data.msg;
    feedback.className = "mt-2 text-sm text-red-600";
  }
}

function extractFromImage(){
  const img = document.getElementById("preview").src;
  document.getElementById("btn-extract").innerText = "מחלץ...";
  fetch("/ocr", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({imageBase64:img})})
  .then(r=>r.json()).then(d=>{
    currentProblem = d.text;
    document.getElementById("manual-input").value = d.text;
    document.getElementById("btn-extract").innerText = "חלץ שאלה מהתמונה";
    startProof();
  }).catch(() => {
    alert("שגיאה בחילוץ התמונה");
    document.getElementById("btn-extract").innerText = "חלץ שאלה מהתמונה";
  });
}

function startProof(){
  currentProblem = document.getElementById("manual-input").value.trim();
  if(!currentProblem){alert("הקלד או העלה שאלה"); return;}
  document.getElementById("proof-section").style.display="";
  document.getElementById("problem-text").innerHTML=currentProblem.replace(/\n/g,"<br>");
  steps=[]; renderSteps();
}

function addStep(){
  const claim = document.getElementById("inp-claim").value.trim();
  const reason = document.getElementById("inp-reason").value.trim();
  if(!claim){alert("הזן טענה"); return;}
  steps.push({claim, reason, status:"pending"});
  document.getElementById("inp-claim").value=""; document.getElementById("inp-reason").value="";
  renderSteps();
}

function renderSteps(){
  const tbody = document.getElementById("steps-body");
  if(steps.length===0){tbody.innerHTML='<tr><td colspan="4" class="text-center p-4">לא נכתבו צעדים עדיין</td></tr>'; return;}
  tbody.innerHTML = steps.map((s,i)=>`<tr>
    <td class="border p-2">${i+1}</td>
    <td class="border p-2">${s.claim}</td>
    <td class="border p-2">${s.reason}</td>
    <td class="border p-2">${s.status}</td>
  </tr>`).join('');
}

function checkStep(){
  if(steps.length === 0) return;
  const last = steps[steps.length-1];
  document.getElementById("feedback").innerText = "בודק...";
  fetch("/check", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({problem:currentProblem, steps, claim:last.claim, reason:last.reason})})
  .then(r=>r.json()).then(d=>{
    steps[steps.length-1].status = d.correct ? "נכון" : "שגוי";
    document.getElementById("feedback").innerText = d.explanation || d.hint || "";
    renderSteps();
  }).catch(() => {
    document.getElementById("feedback").innerText = "שגיאה בחיבור לשרת";
  });
}

function getHint(){alert("בקרוב: רמז מה-AI");}
function showSolution(){alert("בקרוב: פתרון מלא מה-AI");}