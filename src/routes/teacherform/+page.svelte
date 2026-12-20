<script>
// READ: rn ts is kind of not very secure, dont deploy to prod yet

  let message = ''
  let notInGrid = true
  let submitting = false
  let submitted = false
  let confirming = false
  /** @type {FileList | undefined} */
  let files
  /** @type {FileList | undefined} */
  let folderFiles
  // files picked one by one plus story files found in a picked folder
  $: storyFiles = [...(files ?? []), ...(folderFiles ?? [])].filter((file) => /\.(pdf|doc|docx)$/i.test(file.name))
  /** @type {number[]} */
  let authorCounts = []

  /** @param {File} file @param {number} index */
  function removeStory(file, index) {
    const pickedFiles = [...(files ?? [])]
    const fromFilePicker = pickedFiles.includes(file)
    const remainingFiles = new DataTransfer()
    for (const selectedFile of (fromFilePicker ? pickedFiles : folderFiles ?? [])) {
      if (selectedFile !== file) remainingFiles.items.add(selectedFile)
    }
    if (fromFilePicker) files = remainingFiles.files
    else folderFiles = remainingFiles.files
    authorCounts.splice(index, 1)
    authorCounts = authorCounts
    if (storyFiles.length === 1) {
      notInGrid = true
      message = ''
    }
  }

  /** @param {SubmitEvent & { currentTarget: HTMLFormElement }} event */
  async function submitForm(event) {
    event.preventDefault()
    if (submitting || submitted) return
    message = ''
    if (notInGrid) {
      if (!storyFiles.length) {
        message = 'Please choose files or a folder with .pdf, .doc, or .docx files.'
        return
      }
      notInGrid = false
      return
    }
    if (!confirming) {
      confirming = true
      return
    }

    const formData = new FormData(event.currentTarget)
    const fileNames = formData.getAll('filename')
    formData.delete('filename')
    formData.delete('file')
    for (const [index, file] of storyFiles.entries()) {
      const extension = file.name.slice(file.name.lastIndexOf('.'))
      formData.append('file', file, String(fileNames[index]) + extension)
    }
    submitting = true
    try {
      const response = await fetch('/api/submissions', { method: 'POST', body: formData })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || data.ok !== true) {
        message = data.message || 'Could not submit the stories. Please try again.'
        return
      }

      submitted = true
      message = data.count === 1 ? '1 story submitted successfully.' : `${data.count} stories submitted successfully.`
    } catch {
      message = 'Could not submit the stories. Please try again.'
    } finally {
      submitting = false
    }
  }

</script>
<style>
  :global(body) {
    margin: 20px; 
  }
  th, td {
    border: 1px solid black; 
  }
  th, td {
    padding: 8px; 
  }
  table {
    width: 90%;
    margin: 5%;
  }
  fieldset {
    border: 0;
    margin: 0;
    padding: 0;
    min-width: 0;
  }
  .caption {
    font-size: 0.8rem; 
    font-style: italic; 
  }
  #congratulations {
    text-align: center; 
    width: 100%;
    height: 100%;
    font-size: 3rem; 
    display: grid; 
    align-items: center;
    justify-items: center;
    background-color: white;
    top: 0%;
    left: 0%; 
    position: fixed; 
  }
  #submitmore {
    	cursor: pointer; 
	padding: 15px; 
	font-size: 20px; 
	border-radius: 12px; 
	background-color: maroon; 
	color: white; 
	border: none; 
	font-weight: bold; 
	margin-top: 10px; 
  }
  .no-border {
    border: none !important; 
  }
  .smol {
    font-weight: 300;  
    font-size: 0.8rem; 
  }
  th, td {
  border: 1px solid black;
  padding: 8px;
}

th {
  vertical-align: bottom;
}

td {
  vertical-align: top;
}

table {
  width: 90%;
  margin: 20px auto; /* Tighter top/bottom spacing than 5% */
  border-collapse: collapse; /* Removes double-border gaps */
}
thead th {
  vertical-align: top;
}
#different {
  width: 300px;
}
.confirming input, .confirming select {
  border: none;
  background: none;
  appearance: none;
  font: inherit;
  color: inherit;
  padding: 0;
  field-sizing: content;
}
.confirming button {
  display: none;
}
</style>
<form method="post" onsubmit={submitForm}>
<input type="hidden" name="source" value="teacher">
<div hidden={!notInGrid}>
<p style="color: red;">* Indicates required question</p>
<h1>Email:<sup style="color: red;">*</sup></h1>
<p class="caption">Please make sure to type out an email you check consistently, either your Washoe County work email or personal. This is how we will reach out to notify that we have received your submission and later if your students have won. Check email for any spelling or capitalization needed.</p>
<input id="email" name="email" type="email" maxlength="255" placeholder="email" required>

<h1>Teacher name(s):<sup style="color: red;">*</sup></h1>
<input id="info" name="teacher" maxlength="1000" placeholder="Teacher name(s)" required>
<h1>School:<sup style="color: red;">*</sup></h1>
<select id="school" name="school">
  <option value="billinghurst">Billinghurst</option>
  <option value="brown">Brown</option>
  <option value="caughlinranch">Caughlin Ranch</option>
  <option value="coral">Coral</option>
  <option value="Depoali">Depoali</option>
  <option value="deserthigh">Desert High</option>
  <option value="desertskies">Desert Skies</option>
  <option value="dilworth">Dilworth</option>
  <option value="doral">Doral</option>
  <option value="Hunsberger">Hunsberger</option>
  <option value="marceherz">Marce Herz</option>
  <option value="mater">Mater</option>
  <option value="mendive">Mendive</option>
  <option value="mountrose">Mount Rose</option>
  <option value="peavine">Peavine</option>
  <option value="sageridge">Sage Ridge</option>
  <option value="skyranch">Sky Ranch</option>
  <option value="sparksms">Sparks M.S.</option>
  <option value="swope">Swope</option>
  <option value="other">Other</option>
</select>
<br><br>
<p class="caption">If your school is not listed above, type the name of your school here:</p> <br> 
<input id="schoolname" name="schoolname" maxlength="255">
<h1>Upload student files<sup style="color: red;">*</sup></h1>
<p class="caption">Upload .docx, .doc, or .pdf files or a folder containing all stories/essays. A table will open up allowing you to edit file names and add students. We would prefer for Word files and for identifying information about students to be removed from the story, however we can make those adjustments ourselves as well.</p>
<input id="upload" name="file" type="file" accept=".docx,.doc,.pdf" bind:files multiple>
<br>


<p>Or folder upload: </p>
<input id="uploadfolder" type="file" webkitdirectory bind:files={folderFiles}>
<br> 
<br>
<button type="submit">Next</button>
</div>
<fieldset hidden={notInGrid} disabled={notInGrid || submitting || submitted} inert={confirming} class:confirming>
<h2>Submissions: </h2>

<table>

<thead>
  <tr>
  <th class="no-border"></th>
    <th id="different">File Name: <p class="smol">Make sure to name file in the format: Titleofstory_Schoolname</p></th>
    <th>Student Name </th>
    <th>Story Title</th>
    <th>Grade</th>
  </tr>
</thead>
<tbody>
  {#each storyFiles as file, index (file)}
    {@const dot = file.name.lastIndexOf('.')}
    {@const extension = file.name.slice(dot)}
    <tr>
        <th class="no-border"><button type="button" onclick={() => removeStory(file, index)}>X</button></th>
      <th scope="row"><input name="filename" value={file.name.slice(0, dot)} maxlength={255 - extension.length} required>{extension}</th>
      <td>
        {#each Array(authorCounts[index] ?? 1) as _}
        <input name="info-{index}" maxlength="1000" placeholder="Student Name (or Anonymous)" required><br>
        {/each}
        <button type="button" onclick={() => authorCounts[index] = (authorCounts[index] ?? 1) + 1}>Add another student</button>
        <button type="button" onclick={() => authorCounts[index]--} disabled={(authorCounts[index] ?? 1) === 1}>Remove a student</button>
      </td>
      <td><input name="title" maxlength="255" placeholder="Story Title" required></td>
      <td>
        {#each Array(authorCounts[index] ?? 1) as _}
        <select name="grade-{index}">
        <option value="4">4th</option>
        <option value="5">5th</option>
        <option value="6">6th</option>
        <option value="7">7th</option>
        <option value="8">8th</option>
        </select><br>
        {/each}
      </td>
    </tr>
  {/each}
</tbody> 
</table>
  <div hidden={confirming}>
  <button type="button" onclick={() => { notInGrid = true; message = '' }}>Back</button>
  <button type="submit">Next</button>
  </div>
</fieldset>
<div hidden={!confirming}>
  <p>Please confirm the information above is correct before submitting.</p>
  <button type="button" onclick={() => { confirming = false; message = '' }} disabled={submitting || submitted}>Back</button>
  <button type="submit" disabled={submitting || submitted}>{submitting ? 'Submitting...' : 'Submit'}</button>
</div>
<p role="status">{message}</p>
</form>
{#if submitted}
  <div id="congratulations">
    <h1>Thank you for submitting!</h1>
    <button id="submitmore" onclick={() => {window.location.reload()}}>Submit More</button>
  </div>
{/if}
