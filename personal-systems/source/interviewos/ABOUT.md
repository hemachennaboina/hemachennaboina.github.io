# InterviewOS

InterviewOS is a timed technical practice room with 12 prompts covering Java, system design, algorithms, React and Angular.

Choose a track, start the stopwatch, then explain your design or write code. AI review uses the browser's on-device LanguageModel API. A supported browser may need to download a model. Review the critique and practice a follow-up. The local history keeps your last 50 submissions and elapsed times.

The separate concept checklist compares terms and synonyms with a small question-specific rubric. It works without a model. It cannot assess correctness. The original question's rubric also provides context for its follow-up. Code is treated as text and never executed.

React's reducer coordinates the answer, timer, review state and question changes. The optional model session is destroyed after each request. Model responses can be incorrect. No remote AI service or API key is configured.
