<style>

button{ 
	cursor: pointer; 
	padding: 10px; 
	font-size: 20px; 
	border-radius: 12px; 
	background-color: maroon; 
	color: white; 
	border: none; 
	width: 80%; 
	font-weight: bold; 
	margin-top: 10px; 
}
#banner {
    background-color: rgb(229, 240, 169); 
    text-align: center;
    border-radius: 20px; 
    padding: 10px; 
    width: 100%;
    margin: 0 auto; 
}
#flower {
    height: 150px; 
}
#main {
    display: flex; 
    justify-content: center; 
    align-items: center; 
    height: 80px; 
}
#springtext {
    font-size: 80px; 
}
.centere {
    text-align: center; 
}
.submissionbox {
    height: 400px; 
    width: 500px;
    border: 2px solid black; 
    margin: 50px; 
    border-radius: 20px;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;

}
#submissioncontainer {
    display: flex; 
    justify-content: center; 

}
.submissionbutton {
    margin: 20px; 
}
.hidden {
    display: none;
}
.visible {
    display: block; 
}
#background, #teacherbackground {
    background-color: rgba(0, 0, 0, 0.37); 
    width: 100vw; 
    height: 100vh; 
    position: fixed;
    z-index: 12; 
    inset: 0;  
    top: 0px;
    left: 0px; 
}
#fallform, #teacherform {
    position: fixed;
    inset: 0; 
    margin: auto; 
    z-index: 999; 
    width: 80vw; 
    height: 60vh; 
}
#close, #teacherclose {
    z-index: 999; 
    position: fixed; 
    right: 10px;
    top: 10px; 
    font-size: 40px;
    color: white; 
    cursor: pointer; 
    margin: 0;
    line-height: 1; 
}
.submissionpic {
    flex: 1;
    min-height: 0;
    max-width: 100%;
    object-fit: contain;
    margin-top: 20px;
}
</style>
<div id="invisible" class="hidden">
    <div id="background">

    </div>
    <h1 id="close" onclick={closeForm}>X</h1>
    <iframe src="/studentform" id="fallform">Please upgrade to browser that supports iframes. </iframe>
</div>
<div id="invisibleteacher" class="hidden">
    <div id="teacherbackground">

    </div>
    <h1 id="teacherclose" onclick={closeTeacherForm}>X</h1>
    <iframe src="/teacherform" id="teacherform">Please upgrade to browser that supports iframes. </iframe>
</div>
<div class="centere">
    <div id="banner">
    <div id="top"><h2>Submitting For</h2></div>
    <div id="main">
        <img src="/spring.png" id="flower">
        <h1 id="springtext">Spring 2026</h1>
        <img src="/spring.png" id="flower">
    </div>
    <br>
    <h4>Emphasizing argumentative essays worked on in class. Creative writing is still accepted!</h4>
    <h4>Submission Deadline: April 30th</h4>
    </div>
</div>
    <div id="submissioncontainer">
    <div class="submissionbox">
        <img src="/photos/Student.webp" class="submissionpic">
        <button class="submissionbutton" onclick={showForm}>I am submitting stories as a student ↓</button>
    </div>
    
    <div class="submissionbox">
                <img src="/photos/Teacher.webp" class="submissionpic">
    <button class="submissionbutton" onclick={showTeacherForm}>I am submitting stories as a teacher ↓</button>
    </div>
    </div>
    <script>
    function showForm() {
        document.getElementById("invisible")?.classList.remove("hidden");
    }
    function closeForm() {
        document.getElementById("invisible")?.classList.add("hidden");
    }
    function showTeacherForm() {
        document.getElementById("invisibleteacher")?.classList.remove("hidden");
    }
    function closeTeacherForm() {
        document.getElementById("invisibleteacher")?.classList.add("hidden");
    }
    </script>