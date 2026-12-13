/* oxlint-disable react/set-state-in-effect */
import React, { useState, useEffect, useMemo } from "react";

export default function TaskFormModal({
  isOpen,
  onClose,
  onAddTask,
  onUpdateTask,
  editingTask = null,
  categories = [],
  authUser = null,
  onLogin,
  onLogout,
  onGenerateAiDraft,
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [completed, setCompleted] = useState(false);
  const [subtasks, setSubtasks] = useState([]);
  const [subtaskInput, setSubtaskInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [aiPrompt, setAiPrompt] = useState("");
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiDraftNotice, setAiDraftNotice] = useState("");

  const [loginUsername, setLoginUsername] = useState("dhiyaul");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState("");

  const availableCategories = useMemo(
    () => categories.map((c) => c.name),
    [categories]
  );

  // Form hanya diinisialisasi saat modal dibuka atau task yang diedit berganti
  // oxlint-disable-next-line react/set-state-in-effect, react-hooks/exhaustive-deps
  useEffect(() => {
    if (!isOpen) return;

    if (editingTask) {
      setTitle(editingTask.title || "");
      setDescription(editingTask.description || "");
      const matchedCategory =
        editingTask.category && availableCategories.includes(editingTask.category)
          ? editingTask.category
          : availableCategories[0] || "";
      setCategory(matchedCategory);
      setCompleted(Boolean(editingTask.completed));
      setSubtasks(
        editingTask.subtasks
          ? editingTask.subtasks.map((st) => ({
              id: st.id || Math.random(),
              text: st.text,
              completed: Boolean(st.completed),
            }))
          : []
      );
    } else {
      setTitle("");
      setDescription("");
      setCategory(availableCategories[0] || "");
      setCompleted(false);
      setSubtasks([]);
    }
    setSubtaskInput("");
    setErrorMsg("");
    setAiPrompt("");
    setAiError("");
    setAiDraftNotice("");
    setLoginError("");
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editingTask]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen && !isSubmitting && !isGeneratingAi) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, isGeneratingAi, onClose]);

  if (!isOpen) return null;

  const isBusy = isSubmitting || isGeneratingAi || isLoggingIn;

  const handleAddSubtask = (e) => {
    e.preventDefault();
    const trimmed = subtaskInput.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), text: trimmed, completed: false },
    ]);
    setSubtaskInput("");
  };

  const handleRemoveSubtask = (id) => {
    setSubtasks((prev) => prev.filter((s) => s.id !== id));
  };

  const handleAiLogin = async () => {
    if (!loginUsername.trim() || !loginPassword) {
      setLoginError("Username dan password wajib diisi.");
      return;
    }

    setIsLoggingIn(true);
    setLoginError("");
    try {
      await onLogin({
        username: loginUsername.trim(),
        password: loginPassword,
      });
      setLoginPassword("");
    } catch (err) {
      setLoginError(err.message || "Gagal masuk untuk akses asisten draf.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGenerateDraft = async () => {
    const trimmed = aiPrompt.trim();
    if (trimmed.length < 5) {
      setAiError("Tuliskan minimal 5 karakter agar draf dapat disusun.");
      setAiDraftNotice("");
      return;
    }

    setIsGeneratingAi(true);
    setAiError("");
    setAiDraftNotice("");

    try {
      const result = await onGenerateAiDraft(trimmed);
      const draft = result?.draft;
      if (!draft) {
        throw new Error("Respons draf dari server tidak valid.");
      }

      // Isi form sebagai draf saja; user tetap memutuskan kapan menekan Simpan.
      setTitle(draft.title || "");
      setDescription(draft.description || "");
      if (draft.category && availableCategories.includes(draft.category)) {
        setCategory(draft.category);
      } else if (availableCategories.length > 0) {
        setCategory(availableCategories[0]);
      }
      setCompleted(false);
      setSubtasks(
        Array.isArray(draft.subtasks)
          ? draft.subtasks.map((st, idx) => ({
              id: Date.now() + idx,
              text: st.text,
              completed: false,
            }))
          : []
      );
      setErrorMsg("");

      const fallbackText = result?.meta?.fallbackApplied
        ? " Beberapa bagian disesuaikan dengan nilai fallback agar format tetap valid."
        : "";
      setAiDraftNotice(
        `Draf sudah diisikan ke formulir di bawah. Periksa kembali isinya, lalu klik + Simpan Catatan untuk menyimpan.${fallbackText}`
      );
    } catch (err) {
      setAiError(err.message || "Gagal menyusun draf catatan.");
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim()) {
      setErrorMsg("Judul catatan wajib diisi.");
      return;
    }

    const selectedCategory = category || availableCategories[0] || "Internal";

    setIsSubmitting(true);
    setErrorMsg("");

    const payload = {
      title: title.trim(),
      description: description.trim() || undefined,
      category: selectedCategory,
      completed,
      subtasks: subtasks.map((s) => ({
        text: s.text,
        completed: Boolean(s.completed),
      })),
    };

    try {
      if (editingTask) {
        await onUpdateTask(editingTask.id, payload);
      } else {
        await onAddTask(payload);
      }
      onClose();
    } catch (err) {
      setErrorMsg(err.message || "Gagal menyimpan catatan.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={() => {
        if (!isBusy) onClose();
      }}
    >
      <div
        className="bg-white rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-xl border border-slate-100 space-y-4 my-8 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div>
            <h3 id="task-modal-title" className="text-lg font-bold text-slate-900">
              {editingTask ? "Edit Catatan" : "Tambahkan Catatan"}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {editingTask
                ? "Perbarui rincian, kategori, atau subtask catatan."
                : "Susun draf dengan asisten AI atau isi formulir secara manual."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            aria-label="Tutup modal"
            className="text-slate-500 hover:text-slate-800 font-bold min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 transition cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            title="Tutup Modal"
          >
            ✕
          </button>
        </div>

        {!editingTask && (
          <fieldset className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <legend className="text-xs font-bold uppercase tracking-wide text-slate-800 px-1">
                Asisten Draf Catatan
              </legend>
              {authUser && onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 underline cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
                >
                  Keluar ({authUser.username})
                </button>
              )}
            </div>

            {!authUser ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-600">
                  Masuk terlebih dahulu untuk memakai penyusun draf AI. Akun demo: <code className="bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-800">dhiyaul</code> / <code className="bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-800">password123</code>.
                </p>

                {loginError && (
                  <div
                    id="ai-login-error"
                    role="alert"
                    className="bg-rose-50 text-rose-800 text-xs p-2.5 rounded-xl border border-rose-200"
                  >
                    {loginError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="ai-login-username"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Username
                    </label>
                    <input
                      id="ai-login-username"
                      name="username"
                      type="text"
                      autoComplete="username"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={loginUsername}
                      onChange={(e) => {
                        setLoginUsername(e.target.value);
                        if (loginError) setLoginError("");
                      }}
                      aria-invalid={Boolean(loginError)}
                      aria-describedby={loginError ? "ai-login-error" : undefined}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="ai-login-password"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Password
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        id="ai-login-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => {
                          setLoginPassword(e.target.value);
                          if (loginError) setLoginError("");
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                            e.preventDefault();
                            handleAiLogin();
                          }
                        }}
                        aria-invalid={Boolean(loginError)}
                        aria-describedby={loginError ? "ai-login-error" : undefined}
                        className="flex-1 min-w-0 bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600"
                      />
                      <button
                        type="button"
                        aria-pressed={showPassword}
                        aria-label={
                          showPassword
                            ? "Sembunyikan password"
                            : "Tampilkan password"
                        }
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="px-2.5 py-2 min-h-[40px] text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600"
                      >
                        {showPassword ? "Tutup" : "Lihat"}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleAiLogin}
                    disabled={isLoggingIn}
                    className="px-4 py-2 min-h-[44px] text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed rounded-xl transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
                  >
                    {isLoggingIn ? "Memeriksa..." : "Masuk untuk Akses AI"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div>
                  <label
                    htmlFor="ai-prompt-input"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Tulis rencana atau catatan bebas
                  </label>
                  <textarea
                    id="ai-prompt-input"
                    name="aiPrompt"
                    rows={2}
                    maxLength={1000}
                    placeholder="Contoh: Besok selesaikan integrasi API pembayaran, mulai dari cek dokumentasi, buat endpoint backend, lalu uji frontend."
                    value={aiPrompt}
                    onChange={(e) => {
                      setAiPrompt(e.target.value);
                      if (aiError) setAiError("");
                    }}
                    aria-invalid={Boolean(aiError)}
                    aria-describedby={
                      aiError ? "ai-draft-error ai-draft-hint" : "ai-draft-hint"
                    }
                    className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-800 placeholder-slate-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p id="ai-draft-hint" className="text-xs text-slate-600">
                    Hasil hanya mengisi draf formulir, belum tersimpan ke database.
                  </p>
                  <button
                    type="button"
                    onClick={handleGenerateDraft}
                    disabled={isGeneratingAi}
                    className="px-4 py-2 min-h-[44px] text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed rounded-xl transition flex items-center justify-center gap-2 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
                  >
                    {isGeneratingAi ? (
                      <>
                        <span
                          aria-hidden="true"
                          className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"
                        />
                        <span>Menyusun draf...</span>
                      </>
                    ) : (
                      <span>Buat Draf</span>
                    )}
                  </button>
                </div>

                {aiError && (
                  <div
                    id="ai-draft-error"
                    role="alert"
                    className="bg-rose-50 text-rose-800 text-xs p-2.5 rounded-xl border border-rose-200"
                  >
                    {aiError}
                  </div>
                )}

                {aiDraftNotice && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="bg-teal-50 text-teal-900 text-xs p-2.5 rounded-xl border border-teal-200"
                  >
                    {aiDraftNotice}
                  </div>
                )}
              </div>
            )}
          </fieldset>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {errorMsg && (
            <div
              id="task-form-error"
              role="alert"
              className="bg-rose-50 text-rose-800 text-xs p-2.5 rounded-xl border border-rose-200"
            >
              {errorMsg}
            </div>
          )}

          <div>
            <label
              htmlFor="task-title"
              className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wide"
            >
              Judul Catatan <span aria-hidden="true" className="text-rose-600">*</span>
            </label>
            <input
              id="task-title"
              name="title"
              type="text"
              required
              placeholder="Contoh: Rencana Peluncuran Proyek"
              value={title}
              aria-invalid={Boolean(errorMsg)}
              aria-describedby={errorMsg ? "task-form-error" : undefined}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600 transition text-slate-800 placeholder-slate-400"
            />
          </div>

          <div>
            <label
              htmlFor="task-desc"
              className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wide"
            >
              Deskripsi Catatan
            </label>
            <textarea
              id="task-desc"
              name="description"
              rows={3}
              placeholder="Tuliskan deskripsi atau rincian catatan..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600 transition text-slate-800 placeholder-slate-400"
            />
          </div>

          <div>
            <label
              htmlFor="task-subtask-input"
              className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wide"
            >
              Subtask
            </label>
            <div className="flex items-center gap-2">
              <input
                id="task-subtask-input"
                name="subtaskInput"
                type="text"
                placeholder="Tambahkan subtask..."
                value={subtaskInput}
                onChange={(e) => setSubtaskInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    handleAddSubtask(e);
                  }
                }}
                className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600 transition text-slate-800 placeholder-slate-400"
              />
              <button
                type="button"
                onClick={handleAddSubtask}
                className="px-3.5 py-2 min-h-[44px] bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-semibold transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600"
              >
                + Tambah
              </button>
            </div>

            {subtasks.length > 0 && (
              <div className="mt-2 space-y-1.5 max-h-28 overflow-y-auto pr-1">
                {subtasks.map((st) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-700"
                  >
                    <span className="truncate">• {st.text}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSubtask(st.id)}
                      aria-label={`Hapus subtask ${st.text}`}
                      className="text-slate-500 hover:text-rose-600 ml-2 px-1.5 py-1 font-bold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600"
                      title="Hapus Subtask"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="task-category"
              className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wide"
            >
              Kategori
            </label>
            {availableCategories.length === 0 ? (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 space-y-1">
                <p className="font-semibold">Kategori masih kosong.</p>
                <p className="text-amber-800">
                  Silakan buat kategori baru melalui menu <strong>Kategori</strong> di sidebar samping.
                </p>
              </div>
            ) : (
              <select
                id="task-category"
                name="category"
                value={category || availableCategories[0] || ""}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600 transition text-slate-800 cursor-pointer"
              >
                {availableCategories.map((catName) => (
                  <option key={catName} value={catName}>
                    {catName}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <input
              type="checkbox"
              id="task-complete"
              name="completed"
              checked={completed}
              onChange={(e) => setCompleted(e.target.checked)}
              className="w-4 h-4 rounded accent-teal-600 text-teal-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 border-slate-300 cursor-pointer"
            />
            <label
              htmlFor="task-complete"
              className="text-xs font-medium text-slate-700 cursor-pointer select-none"
            >
              Tandai langsung sebagai <strong>Selesai (Completed)</strong>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isBusy}
              className="px-4 py-2 min-h-[44px] text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="px-5 py-2 min-h-[44px] text-xs font-bold text-white bg-[#138D7D] hover:bg-[#0f7668] active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              {isSubmitting ? (
                <>
                  <span
                    aria-hidden="true"
                    className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"
                  />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <span>{editingTask ? "Simpan Perubahan" : "+ Simpan Catatan"}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
