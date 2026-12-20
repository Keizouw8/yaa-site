<script>
// READ: rn ts is kind of not very secure, dont deploy to prod yet

  let submitting = false
  let submitted = false
  let message = ''
  let authorCount = 1
  let pdfUrl = ''
  /** @type {FormData | null} */
  let pendingSubmission = null
  /** @type {Promise<string> | null} */
  let docxPreview = null
  let schoolLabel = ''

  /** @param {SubmitEvent & { currentTarget: HTMLFormElement }} event */
  function previewForm(event) {
    event.preventDefault()
    message = ''
    const formData = new FormData(event.currentTarget)
    const file = formData.get('file')
    const blurb = String(formData.get('blurb')).trim()

    if (!(file instanceof File) || !file.size) {
      message = 'Please upload your story.'
      return
    }
    const fileName = file.name.toLowerCase()
    if (!/\.(pdf|doc|docx)$/.test(fileName)) {
      message = 'Only .pdf, .doc, and .docx files are allowed.'
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      message = 'File must be 5 MB or smaller.'
      return
    }
    if (!blurb || blurb.split(/\s+/).length > 50) {
      message = 'Please enter a blurb of up to 50 words.'
      return
    }

    pendingSubmission = formData
    schoolLabel = /** @type {HTMLSelectElement} */ (event.currentTarget.elements.namedItem('school')).selectedOptions[0].text
    if (fileName.endsWith('.pdf')) pdfUrl = URL.createObjectURL(file)
    if (fileName.endsWith('.docx')) {
      const mammothUrl = 'https://cdn.jsdelivr.net/npm/mammoth@1.13.0/mammoth.browser.min.js/+esm'
      docxPreview = import(/* @vite-ignore */ mammothUrl)
        .then(async ({ default: mammoth }) => {
          const result = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() })
          return result.value
        })
    }
  }

  function closePreview() {
    if (pdfUrl) URL.revokeObjectURL(pdfUrl)
    pdfUrl = ''
    docxPreview = null
    pendingSubmission = null
    message = ''
  }

  async function submitForm() {
    if (!pendingSubmission || submitting || submitted) return
    message = ''
    submitting = true
    try {
      const response = await fetch('/api/submissions', { method: 'POST', body: pendingSubmission })
      const data = await response.json().catch(() => ({}))

      if (!response.ok || data.ok !== true) {
        message = data.message || 'Something went wrong while submitting. Please try again.'
        return
      }

      submitted = true
      message = 'Submission received successfully!'
    } catch {
      message = 'Something went wrong while submitting. Please try again.'
    } finally {
      submitting = false
    }
  }

</script>
<style>
  :global(body) {
    margin: 20px; 
  }
#confirmation {
  z-index: 20; 
  width: 100vw; 
  height: 100vh; 
  position: fixed; 
  left: 0px; 
  top: 0px; 
  background-color: white;
  overflow-y: auto;
}
  table {
    border-collapse: collapse;
    margin-bottom: 20px;
  }
  th, td {
    border: 1px solid black;
    padding: 8px;
    text-align: left;
    vertical-align: top;
  }
  #congratulations {
    z-index: 999;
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
</style>

{#if pendingSubmission}
  {@const file = pendingSubmission.get('file')}
  {@const grades = pendingSubmission.getAll('grade')}
  <div id="confirmation">
    <table>
      <tbody>
        <tr><th>Email</th><td>{pendingSubmission.get('email')}</td></tr>
        <tr><th>Story Title</th><td>{pendingSubmission.get('title')}</td></tr>
        <tr>
          <th>Author(s)</th>
          <td>
            {#each pendingSubmission.getAll('info') as name, index}
            {name} ({grades[index]}th grade)<br>
            {/each}
          </td>
        </tr>
        <tr><th>School</th><td>{pendingSubmission.get('schoolname') || schoolLabel}</td></tr>
        <tr><th>Blurb</th><td>{pendingSubmission.get('blurb')}</td></tr>
        <tr><th>Story File</th><td>{file instanceof File ? file.name : ''}</td></tr>
      </tbody>
    </table>
    {#if pdfUrl}
      <iframe title="PDF story preview" src={pdfUrl} width="80%" height="80%"></iframe>
    {:else if docxPreview}
      {#await docxPreview}
        <p>Loading preview…</p>
      {:then html}
        <iframe title="Word document preview" sandbox="" srcdoc={`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:">${html}`} width="80%" height="80%"></iframe>
      {:catch}
        <p>Could not preview this Word document.</p>
      {/await}
    {/if}
    <br> 
    <p>Please confirm your story has no identifying information or pictures before submitting. </p>
    <button onclick={closePreview} disabled={submitting || submitted}>Back</button>
    <button onclick={submitForm} disabled={submitting || submitted}>
      {submitting ? 'Submitting...' : 'Submit'}
    </button>
    <p role="status">{message}</p>
  </div>
{/if}
<form method="post" onsubmit={previewForm} inert={!!pendingSubmission}>
<p style="color: red;">* Indicates required question</p>
<h1>Email:<sup style="color: red;">*</sup></h1>
<p>Please enter your email address exactly. You can use a parent or guardian's email. This is how we'll notify you if you are one of the short stories selected to be published. Due to the number of applications, we might not be able to give back rejection notices, we apologize.</p>
<input id="email" name="email" type="email" maxlength="255" placeholder="email" required>
<h1>Your short story title:<sup style="color: red;">*</sup></h1>
<input id="title" name="title" maxlength="255" placeholder="title" required>
<!-- , age(s), grade(s), school(s):-->
<h1>Your full name(s) and grade(s):<sup style="color: red;">*</sup></h1>
<p>If you or a teammate wish to remain anonymous both here and in the book publication if selected as a winner, make sure to specify here. </p>

<div id="newdropdowns">
{#each Array(authorCount) as _}
<input name="info" maxlength="1000" placeholder="full name" required>
<select name="grade">
  <option value="4">4th</option>
  <option value="5">5th</option>
  <option value="6">6th</option>
  <option value="7">7th</option>
  <option value="8">8th</option>
</select>
<br>
{/each}
</div>
<button type="button" onclick={() => authorCount++}>I have multiple authors, add another author</button>
<button type="button" onclick={() => authorCount--} disabled={authorCount === 1}>Remove an author</button>
<h1>School(s):<sup style="color: red;">*</sup></h1>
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
</select>
<br><br>
<i>If your school is not listed above, type the name of your school here:</i> <br>
<input id="schoolname" name="schoolname" maxlength="255">
<h1>Your short response blurb (50 words max):<sup style="color: red;">*</sup></h1>
<textarea id="blurb" name="blurb" placeholder="blurb" required></textarea>
<h1>Upload your story<sup style="color: red;">*</sup></h1>
<p>Accepted file types for stories are .docx, .doc, and .pdf. The maximum file size is 5 MB. If your short story was handwritten, type it out and attach as a document. Font and formatting will be adjusted as needed by us! If you have an illustration, attach it inside the document. Please keep an eye out around Nov 1st - Nov 30th for an email.</p>
<input id="upload" name="file" type="file" accept=".docx,.doc,.pdf" required>
<h1> Terms of Publication<sup style="color: red;">*</sup></h1> 
<p>By checking this box, authors and parents agree to have their short story, blurb, and photo (if attached) published in the Young Author's Anthology, distributed to elementary school libraries, and featured on the website in future years. Please make sure to review our Terms and Conditions on the yaa.org as this description is only a condensed version of those terms. </p> 
<input id="terms" name="terms" type="checkbox" value="true" required>
<br> 

<button type="submit">
Ready to submit
</button>
{#if !pendingSubmission}<p role="status">{message}</p>{/if}
</form>
{#if submitted}
  <div id="congratulations">
    <h1>Thank you for submitting!</h1>
  </div>
{/if}