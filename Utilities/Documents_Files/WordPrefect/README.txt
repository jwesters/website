WordPrefect 6.x
Independent browser edition • Web update 2.3

Extract the entire folder and open index.html in a current desktop browser.
For GitHub Pages, keep the folder contents together. No build step is needed.
The local copy runs offline. On a phone, swipe the menu and key strips sideways.

Start in blue Text view. Page shows fonts and columns on a continuous white
sheet. Use File > Print preview for page boundaries. For a PDF, choose Print /
Save PDF and select the PDF destination in the browser. Use Letter paper at
100% scale. Check page breaks and disable browser headers and footers.

View > Modern conveniences adds a toolbar, live word count and extra shortcuts.
View > Preferences changes the blue screen colours. F3 opens Help.
F1 cancels, F2 searches, F4 indents, F5 lists files and F10 saves.
Alt+F3 opens Reveal Codes. Click a formatting tag to change or remove it while keeping
its text. Use Undo if needed. Use the menus when your system takes a shortcut.

Keep a backup
Open drafts autosave locally. F10 saves a named snapshot in a browser-only
virtual drive. F5 switches to a matching open draft. Open saved copy retrieves
the snapshot separately. File > Export > wpx creates a portable editable copy
with page settings. Use File > Import file to bring it back. Clearing site data,
moving the app, changing browsers, private browsing or reaching a storage
limit may make drafts unavailable. Avoid editing in more than one tab.

Writing tools
Tools > Spelling uses a US word list with regional spelling adjustments.
GrammarClassic checks common patterns offline. Choose a style and review
each suggestion. Readability scores are estimates. The pocket thesaurus
covers a limited selection of common words. Online grammar is optional.
Send and check transmits the whole plain text to the displayed service.
Use offline review for sensitive material. The server may restrict requests.

Try a merge
File > Templates > Letter includes {{Name}}. Tools > Mail merge accepts a
heading row followed by one line per recipient. Separate fields with commas.
Keep each placeholder in one text style. Results appear in a new document.
Tools > Record macro starts or stops one local recording of typed characters
and basic formatting commands. Play macro replays it at the current cursor.

Compatibility
This is an independent implementation. It does not run DOS software,
Grammatik, WordPerfect macros or the original formatting engine.
The original file formats are supported in part. Always keep your source.
DOCX export includes inline pictures and simple Word equations. Fractions,
powers, subscripts and roots are supported. Complex math can be simplified.
Word import focuses on body text and does not reconstruct embedded images or
math objects. RTF saves equation source and picture descriptions. Tables can
flatten to text. Keep WPX originals for further editing. HTML import is filtered. WPD reading is experimental text
recovery for unencrypted WP6 files. WPD export uses a minimal plain-text
stream. Accents, special characters and formatting may be lost. Review all
conversions. The import size limit is 16 MB. Use WPX for continued editing.
Notes are editable numbered text. Short footnotes move to the bottom in
print preview. Oversized notes may appear at the end. Numbering is manual
after edits. Tab spacing is uniform. Use Layout for table row operations.

Markdown edition
Select MD, View > Markdown, or Ctrl+Shift+M. Edit the source on the left
and see the result on the right. On small screens use Preview and Source.
Open Example.md with File > Import file to try it. The app also reads
.markdown and .mdown files. No network connection is required.

Apply (Ctrl+Enter) updates the current document. Open copy creates a new
draft. Copy copies the Markdown to the clipboard. Export .md (Ctrl+S while
editing Markdown) saves the source without changing the current document.
Click Apply to commit changes before leaving the editor. In the main editor,
File > Export > Markdown (.md) converts the current body to Markdown.

The app keeps imported Markdown source until you edit the formatted body.
After rich-text edits, Markdown is regenerated. Spacing, list indentation,
links, and code fences may be normalized. Tables use the first row as a header.
Page layout, fonts, underline and other print-specific styles do not translate
to Markdown. Use WPX or Open copy to keep your original formatting.
Remote images stay as references with labelled placeholders. Embedded HTML
is treated as text except for line breaks. The offline parser is Marked,
distributed under the MIT licence in Marked-Licence.md.


Web update 2

Try File > Import file > Fractions.wpx. Select Page and click an equation to
edit it. Use Layout > Equation for new LaTeX expressions. The bundled KaTeX
engine renders MathML locally. Choose Layout > Picture, paste an image or
drop a PNG, JPEG or WebP onto the editor. Click the picture to set width,
alignment and wrapping. Images are resized to 1,400 pixels on the long side.
Large pictures can fill browser storage. Export a WPX backup after editing.

Apply headings with Format > Paragraph style, then use Layout > Table of
contents. Preview automatically refreshes heading names and page numbers.
To see the latest headings in the editor, click the contents list and refresh.
Use WPX for working files and Print / PDF for the full visual layout.
The Markdown editor preserves Markdown features. Embedded picture and
equation objects can become text or references when converted to Markdown.

View > Screen font offers Classic and two original pixel-style faces derived
from DejaVu Sans Mono. View > Focus mode hides the controls. Press Esc to
exit or tap the top-right button. Tabs appear with multiple documents.
Hold Shift, Ctrl or Alt to see a second row of commands in the key strip.
Some browsers reserve shortcuts. Alt+F4 is reserved for closing the window.
Alt+F3 opens Reveal Codes. Use + Code to format the current selection.
Click an inline tag to change or remove it. To move a code, highlight the
destination first, then click the tag and choose Move to selection.

File > Revision history keeps the last 40 snapshots across documents.
The app takes a snapshot after a short pause in editing and when switching
documents. Restore copy leaves the active version intact. IndexedDB storage
is local. If unavailable, the history lasts only for the current session.
Edit > Compare documents compares text. Very large changes are grouped.
Edit > Advanced search finds patterns and formatting. Use ordinary Replace
for literal substitutions.

Tools > Typing options defaults to Canadian adjustments. Choose American
or British for common spelling variants. QuickCorrect fixes common typos.
QuickWords expands shortcuts such as ;ty when followed by a space. Edit
either list under Typing options. Turn Markdown shortcuts on there to use
headings, lists and emphasis while typing. Tools > Writing report shows
repeated terms and the longest sentence. Review suggestions individually.

Use Tools > Record macro twice to start and stop recording. Macro library
lets you name, edit, save and assign Alt+1 through Alt+9. It records typing
and basic formatting, not arbitrary editor actions or scripts.


Web update 2.1 — WordPrefect dialogs

All application menus, confirmation windows, preferences, dropdown lists,
colour swatches, editor right-click menu and file import panels now use WordPrefect's own styling.
Choose a dropdown with the mouse or keyboard. Enter/Space opens or selects,
arrows move through choices, and Escape closes the list. Escape or F1 backs
out of a dialog; the title-bar close button also closes it.

Markdown Cancel opens a matching confirmation window when edits are pending.
The source editor stores an unapplied draft locally after a short pause in
typing and on page hide. Reopen MD to recover it. Apply, Open copy or Discard
clears recovery for that draft. Export .md or Apply before leaving if storage
is unavailable. Paste from the Edit menu provides an in-app clipboard text
field; Ctrl+V in the document still works.

Import document and Insert picture now have matching panels. Drop files on
the panel or choose Browse. Browse opens the operating system's file picker
because websites require permission to read local files. Print/PDF first
shows WordPrefect's print preview; the final Print / Save PDF uses the
browser's print dialog. Download, fullscreen and browser permission notices
remain under browser control.

Web update 2.2 — Proofing and vocabulary

Pocket thesaurus: search is case-insensitive; select a word or place the
cursor in one before opening Tools > Thesaurus. Browse meaning groups,
parts of speech, synonyms and opposites (where available). Common word
endings resolve to base entries. Choose a term, look it up in turn, or
replace the matching document word. Adjust tense and word endings manually.
The locally curated thesaurus is not a complete English lexical database.

The spelling dictionary now includes 163,040 verified base/inflected forms,
plus extra regional, classroom and technology vocabulary. Typing options
defaults to Canadian spelling while accepting US/UK alternatives; enable
Enforce regional spelling for stricter consistency. Acronym and initial
capital handling are configurable. Unknown-word QuickCorrect avoids
automatically changing recognized words. Common misspellings are prioritized;
suggestions use single edits and bounded edit-distance ranking.
Tools > Dictionary lookup provides spelling verification and short sense
descriptions when available. Tools > Personal dictionary accepts pasted
word lists, saves additions locally, and exports a plain-text list.

GrammarClassic has separate grammar, punctuation and clarity controls and
seven writing profiles including Elementary, Junior high and High school.
Review a selected passage or the whole document. URLs, email addresses,
numeric codes and code/math content are skipped where recognized. Rules
are advisory, not a full contextual grammar engine. The Writing report
shows categorized counts, with a Back button in Readability and review.
All core proofing features work offline; the optional online grammar
service still requires an explicit request and a network connection.

Web update 2.3 — Extended and online thesaurus

The bundled Pocket thesaurus now contains 2,407 indexed terms and phrases
in 650 curated meaning groups. It remains available immediately, offline.

INSTALL FULL OFFLINE VOCABULARY (recommended)
  1. Open Tools > Offline thesaurus pack.
  2. Select Download & install. This downloads the English MyThes
     thesaurus maintained in the LibreOffice dictionaries repository
     (about 18 MB). The full dataset is not included in this ZIP.
  3. Wait until the dialog displays the actual installed headword count.
     Future lookups use the installed data without internet access.
     IndexedDB stores it on the same browser/site. Private sessions,
     storage clearing, browser changes, or a different web address can
     require reinstalling the pack. Export pack saves a portable copy.
  4. If the download is blocked, download th_en_US_v2.dat manually:
     https://raw.githubusercontent.com/LibreOffice/dictionaries/master/en/th_en_US_v2.dat
     Then choose Import .dat in WordPrefect and select the saved file.
     The .idx file is not required. If browser storage is unavailable,
     the pack is available for the current session only.

Source: LibreOffice dictionaries, English MyThes / WordNet-derived data.
https://github.com/LibreOffice/dictionaries/blob/master/en/th_en_US_v2.dat
Princeton WordNet licence:
https://wordnet.princeton.edu/license-and-commercial-use
The app indexes the source locally, groups by part of speech and sense,
and identifies explicitly tagged antonyms and related terms separately.
Word endings may be adjusted manually for the sentence.

ONLINE LOOKUP
Tools > Online thesaurus, or Online from Pocket thesaurus (Ctrl+F1).
The selected word is prefilled. Only the entered word or short phrase
is transmitted when you click Search online; no document text or left/
right context is submitted automatically. Online results are labelled
with the service and distinguish synonyms, antonyms and related terms.
The same choose/replace and back-navigation controls are available.
Datamuse (https://www.datamuse.com/api/) currently offers free keyless
queries; it has announced an API-key requirement from February 1, 2027.
Free Dictionary API (https://dictionaryapi.dev/) is an alternative.
Availability, limits, and network/browser permissions are outside the
app's control. Neither service is needed for installed offline lookups.
