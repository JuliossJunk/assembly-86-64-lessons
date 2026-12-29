function complete(i) {
  return (
    Boolean(saved.pass[lessons[i].id]) &&
    lessons[i].quiz.every(
      (q, j) => saved.quiz[lessons[i].id + "-" + j] === q.answer,
    )
  );
}
function renderQuiz() {
  let l = lessons[idx];
  $("quiz").innerHTML = l.quiz
    .map(
      (q, j) =>
        '<div class="quizq"><b>' +
        (j + 1) +
        ". " +
        esc(q.question) +
        '</b><div class="qoptions">' +
        q.options
          .map(
            (o, k) =>
              '<button class="opt ' +
              (saved.quiz[lessons[idx].id + "-" + j] === k
                ? k === q.answer
                  ? "correct"
                  : "wrong"
                : "") +
              '" data-q="' +
              j +
              '" data-a="' +
              k +
              '">' +
              esc(o) +
              "</button>",
          )
          .join("") +
        '</div><div class="feedback ' +
        (saved.quiz[lessons[idx].id + "-" + j] === q.answer ? "pass" : "") +
        '">' +
        (saved.quiz[lessons[idx].id + "-" + j] === undefined
          ? ""
          : saved.quiz[lessons[idx].id + "-" + j] === q.answer
            ? "Верно! " + esc(q.explain)
            : "Пока неверно. " + esc(q.explain) + " Попробуй ещё раз.") +
        "</div></div>",
    )
    .join("");
  document.querySelectorAll("[data-q]").forEach(
    (b) =>
      (b.onclick = () => {
        saved.quiz[lessons[idx].id + "-" + b.dataset.q] = Number(b.dataset.a);
        store();
        renderQuiz();
        renderNav();
        completion();
      }),
  );
}
function completion() {
  meter();
  const el = $("completion");
  if (!el) return;
  const done = complete(idx),
    justFinished =
      done && !el.classList.contains("finished") && el.textContent !== "";
  el.classList.toggle("finished", done);
  el.textContent = done
    ? "✓ Урок завершён"
    : "Для завершения: пройди тесты кода и 2 вопроса";
  if (justFinished) typeBrief(el);
}
