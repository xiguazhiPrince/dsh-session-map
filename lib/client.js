window.__ModuleLoader__.load({
	id: "@xiguazhiprince/dsh-session-map",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		// \0rolldown/runtime.js
		var __create = Object.create;
		var __defProp = Object.defineProperty;
		var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
		var __getOwnPropNames = Object.getOwnPropertyNames;
		var __getProtoOf = Object.getPrototypeOf;
		var __hasOwnProp = Object.prototype.hasOwnProperty;
		var __copyProps = (to, from, except, desc) => {
			if (from && typeof from === "object" || typeof from === "function") for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
				key = keys[i];
				if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
					get: ((k) => from[k]).bind(null, key),
					enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
				});
			}
			return to;
		};
		var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
			value: mod,
			enumerable: true
		}) : target, mod));
		let react = require("react");
		react = __toESM(react, 1);
		let react_dom = require("react-dom");
		// src/session-map/format.ts
		/**
		* Display formatters for the overview figures and the toolbar.
		*
		* Every formatter is total over `unknown`: the values reach a plugin as Host
		* projection wire data, so a missing or mistyped field renders as the dash
		* rather than breaking a card.
		*
		* @module dsh-session-map/session-map/format
		*/
		/**
		* Render a millisecond duration.
		* @param ms - duration in milliseconds, as wire data.
		* @returns seconds, minutes, or the dash when the value is not a positive duration.
		*/
		function formatMs(ms) {
			if (typeof ms !== "number" || !Number.isFinite(ms) || ms <= 0) return "—";
			if (ms < 1e3) return Math.round(ms) + " ms";
			const seconds = ms / 1e3;
			if (seconds < 60) return seconds.toFixed(1) + " s";
			const minutes = Math.floor(seconds / 60);
			return minutes + " min " + Math.round(seconds - minutes * 60) + " s";
		}
		/**
		* Render a count.
		* @param value - count as wire data.
		* @returns the number as text, or the dash when it is not one.
		*/
		function formatCount(value) {
			if (typeof value !== "number" || !Number.isFinite(value)) return "—";
			return String(value);
		}
		/**
		* Clamp a finite number into a range, falling back to the lower bound.
		* @param value - the number to clamp.
		* @param min - lower bound.
		* @param max - upper bound.
		* @returns the clamped value, or `min` when `value` is not finite.
		*/
		function clampNumber(value, min, max) {
			if (!Number.isFinite(value)) return min;
			if (value < min) return min;
			if (value > max) return max;
			return value;
		}
		/**
		* The message of a thrown value, or its string form when it carries none.
		* @param cause - the thrown value.
		* @returns display text for the error.
		*/
		function errorText$5(cause) {
			const message = typeof cause === "object" && cause !== null ? cause.message : void 0;
			return String(message ? message : cause);
		}
		// src/session-map/branch.ts
		/**
		* Composer Git branch badge.
		*
		* The browser cannot run `git`, so the branch is read from the repository's
		* metadata through the Host's `workspaceFiles` Remote: `.git/HEAD` names the
		* checked-out branch, a `.git` file points at the real directory of a linked
		* worktree, and a change notification on whichever HEAD was found keeps the
		* badge current when the reader switches branch. Every read carries an
		* absolute path resolved against the Session's working directory, and the
		* selected execution host when the Session runs remotely.
		*
		* A folder without a repository is a normal state, not an error: the badge
		* says so and follows `.git` itself, so initialising a repository later also
		* reaches the display.
		*
		* @module dsh-session-map/session-map/branch
		*/
		/**
		* Parse `.git/HEAD`.
		*
		* Symbolic HEADs name a branch under `refs/heads/`; any other ref is kept whole
		* and marked detached because it is not the branch people mean when they ask
		* for the current branch. A plain commit id is a detached HEAD and is shortened
		* the way `git` shortens it.
		* @param text - the complete HEAD file.
		* @returns the parsed value, or `undefined` when the file is not a HEAD this
		* display understands.
		*/
		function parseHead(text) {
			const first = text.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0];
			const line = first === void 0 ? "" : first.trim();
			if (line.startsWith("ref: ")) {
				const ref = line.slice(5).trim();
				if (ref === "") return void 0;
				if (ref.startsWith("refs/heads/")) {
					const branch = ref.slice(11);
					return branch === "" ? void 0 : {
						branch,
						detached: false
					};
				}
				return {
					branch: ref,
					detached: true
				};
			}
			if (/^[0-9a-f]{7,64}$/i.test(line)) return {
				branch: line.slice(0, 7),
				detached: true
			};
		}
		/**
		* Parse the first line of a `.git` file.
		* @param text - the complete `.git` file of a linked worktree or submodule.
		* @returns the `gitdir:` target, or `undefined` when the file is not one.
		*/
		function parseGitdir(text) {
			const first = text.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0];
			const line = first === void 0 ? "" : first.trim();
			const match = /^gitdir:\s*(.+)$/i.exec(line);
			if (match === null) return void 0;
			const target = match[1]?.trim() ?? "";
			return target === "" ? void 0 : target;
		}
		/** Whether a path uses a Windows drive or UNC prefix. */
		function isWindowsStylePath(value) {
			return /^[A-Za-z]:[/\\]/.test(value) || value.startsWith("\\\\");
		}
		/**
		* Resolve a workspace-relative path into the Host-facing spelling.
		*
		* Mirrors the product's own helper: an already absolute path stays as given,
		* and a relative path joins the Session's directory with its separator style.
		* @param cwd - the Session's working directory, when known.
		* @param path - absolute or workspace-relative path.
		* @returns an absolute path when a directory is available, otherwise the input.
		*/
		function resolveSessionPath(cwd, path) {
			if (path.startsWith("/") || isWindowsStylePath(path)) return path;
			if (cwd === void 0 || cwd === "") return path;
			const separator = isWindowsStylePath(cwd) && cwd.includes("\\") ? "\\" : "/";
			return `${cwd.replace(/[/\\]+$/, "")}${separator}${path.replace(/^(?:\.?[/\\])+/, "")}`;
		}
		/**
		* Bind one absolute path to the Session's execution host, when it has one.
		* @param path - absolute path on the local machine or the named host.
		* @param hostId - remote execution host id, omitted for the local host.
		* @returns the workspace-file location.
		*/
		function workspaceLocation(path, hostId) {
			return hostId === void 0 || hostId === "" ? { path } : {
				path,
				hostId
			};
		}
		/**
		* Resolve a `gitdir:` target against the `.git` file that named it.
		*
		* Git writes an absolute path in most linked worktrees and a path relative to
		* the directory holding the `.git` file in submodules; both forms are accepted,
		* with either slash direction.
		* @param baseFile - absolute path of the `.git` file.
		* @param target - the `gitdir:` value.
		* @returns the absolute target path, without a trailing slash.
		*/
		function resolveGitPath(baseFile, target) {
			const normalized = target.replace(/\\/g, "/");
			const drive = /^[A-Za-z]:/.exec(normalized);
			if (normalized.startsWith("/") || normalized.startsWith("//") || drive !== null) return normalizePath(normalized);
			const base = baseFile.replace(/\\/g, "/");
			const slash = base.lastIndexOf("/");
			const directory = slash >= 0 ? base.slice(0, slash) : "";
			return normalizePath(directory === "" ? normalized : directory + "/" + normalized);
		}
		/**
		* Collapse `.` and `..` segments while preserving the path's root form.
		* @param path - an absolute or relative slash path.
		* @returns the collapsed path.
		*/
		function normalizePath(path) {
			const prefix = path.startsWith("//") ? "//" : /^[A-Za-z]:/.exec(path)?.[0] ?? (path.startsWith("/") ? "/" : "");
			const rest = path.slice(prefix.length);
			const parts = [];
			for (const part of rest.split("/")) {
				if (part === "" || part === ".") continue;
				if (part === "..") {
					parts.pop();
					continue;
				}
				parts.push(part);
			}
			const body = parts.join("/");
			if (prefix === "/") return "/" + body;
			if (prefix === "//") return "//" + body;
			if (prefix === "") return body;
			return prefix + "/" + body;
		}
		/**
		* Whether a failed read means the path simply is not there in the form asked
		* for, which is how a linked-worktree `.git` file and a folder without a
		* repository both present themselves.
		* @param error - the Remote failure.
		* @returns true when the caller should try the next path.
		*/
		function isMissing(error) {
			return error.code === "workspace-file/not-found" || error.code === "workspace-file/not-regular-file" || error.code === "workspace-file/not-text";
		}
		/**
		* Resolve the current branch of one Session's workspace.
		*
		* The common case reads `.git/HEAD` directly. A `gitdir:` file (a linked
		* worktree or a submodule checkout) is followed to its HEAD. Everything else is
		* reported as "not a repository"; only a genuine failure becomes an error.
		* @param files - the `workspaceFiles` Remote.
		* @param sessionId - the Session whose filesystem authorizes the read.
		* @param signal - cancellation for unmount or Session change.
		* @returns the branch, the no-repository state, or an error with its message.
		*/
		async function readGitBranch(files, sessionId, directory, hostId, signal) {
			try {
				const head = await files.read(sessionId, workspaceLocation(resolveSessionPath(directory, ".git/HEAD"), hostId), {}, signal);
				if (head.ok) {
					const parsed = parseHead(head.value.text);
					if (parsed !== void 0) return {
						status: "branch",
						branch: parsed.branch,
						detached: parsed.detached,
						headPath: head.value.absolutePath,
						isWorktree: false
					};
					return {
						status: "error",
						message: "无法解析 .git/HEAD",
						watchPath: head.value.absolutePath
					};
				}
				if (!isMissing(head.error)) return failureState(head.error);
				const markerPath = resolveSessionPath(directory, ".git");
				const marker = await files.read(sessionId, workspaceLocation(markerPath, hostId), {}, signal);
				if (!marker.ok) {
					if (isMissing(marker.error)) return {
						status: "none",
						watchPath: markerPath
					};
					return failureState(marker.error);
				}
				const gitdir = parseGitdir(marker.value.text);
				if (gitdir === void 0) return {
					status: "none",
					watchPath: markerPath
				};
				const gitDir = resolveGitPath(marker.value.absolutePath, gitdir);
				const headPath = gitDir + "/HEAD";
				const linked = await files.read(sessionId, workspaceLocation(headPath, hostId), {}, signal);
				if (!linked.ok) {
					if (isMissing(linked.error)) return {
						status: "none",
						watchPath: markerPath
					};
					return failureState(linked.error);
				}
				const parsed = parseHead(linked.value.text);
				if (parsed === void 0) return {
					status: "error",
					message: "无法解析 " + headPath,
					watchPath: headPath
				};
				const commonDir = await files.read(sessionId, workspaceLocation(gitDir + "/commondir", hostId), {}, signal);
				return {
					status: "branch",
					branch: parsed.branch,
					detached: parsed.detached,
					headPath,
					isWorktree: commonDir.ok
				};
			} catch (cause) {
				if (signal.aborted) return { status: "loading" };
				return {
					status: "error",
					message: errorText$5(cause)
				};
			}
		}
		/**
		* Turn a Remote failure into display state.
		* @param error - the failure.
		* @returns the error state, with the Host message when it has one.
		*/
		function failureState(error) {
			return {
				status: "error",
				message: error.message ?? error.code ?? "读取 Git 分支失败"
			};
		}
		/**
		* Follow one repository's HEAD and re-resolve on every write.
		* @param runtime - the Remote face.
		* @param sessionId - the Session whose workspace is read.
		* @param directory - the Session's absolute working directory, when known.
		* @param hostId - the Session's execution host, when it is not the local machine.
		* @returns the latest state, starting as loading.
		*/
		function useGitBranch(runtime, sessionId, directory, hostId) {
			const [state, setState] = react.useState({ status: "loading" });
			react.useEffect(() => {
				if (directory === void 0) {
					setState({
						status: "none",
						watchPath: ""
					});
					return;
				}
				const controller = new AbortController();
				let disposed = false;
				let handle;
				const run = async () => {
					for (;;) {
						const reading = await readGitBranch(runtime.workspaceFiles, sessionId, directory, hostId, controller.signal);
						if (disposed || controller.signal.aborted) return;
						setState(reading);
						if (reading.status === "loading") return;
						const watchPath = reading.status === "branch" ? reading.headPath : reading.watchPath;
						if (watchPath === void 0) return;
						let changed = false;
						try {
							handle = runtime.workspaceFiles.changes(sessionId, workspaceLocation(watchPath, hostId), controller.signal);
							for await (const frame of handle) {
								if (disposed || controller.signal.aborted) return;
								if (frame.kind === "change") {
									changed = true;
									break;
								}
							}
						} catch {
							return;
						} finally {
							handle?.dispose?.();
							handle = void 0;
						}
						if (!changed) return;
					}
				};
				run();
				return () => {
					disposed = true;
					controller.abort();
					handle?.dispose?.();
					handle = void 0;
				};
			}, [
				runtime,
				sessionId,
				directory,
				hostId
			]);
			return state;
		}
		/**
		* First non-empty string in a list of projected or snapshot values.
		* @param values - candidate values from most to least specific.
		* @returns the first non-empty string, or `undefined`.
		*/
		function firstNonEmpty(...values) {
			for (const value of values) if (typeof value === "string" && value !== "") return value;
		}
		/**
		* Project one state into its visible text and its tooltip.
		* @param state - the current reading.
		* @returns text, title, and the modifier class.
		*/
		function branchBadgeView(state) {
			switch (state.status) {
				case "loading": return {
					text: "Git …",
					title: "正在读取当前 Git 分支",
					className: "dsm-git dsm-git--muted",
					worktree: false
				};
				case "branch":
					if (state.detached) return {
						text: state.branch,
						title: (state.isWorktree ? "分离 HEAD（工作树）：" : "分离 HEAD：") + state.branch,
						className: "dsm-git",
						worktree: state.isWorktree
					};
					return {
						text: state.branch,
						title: (state.isWorktree ? "当前 Git 分支（工作树）：" : "当前 Git 分支：") + state.branch,
						className: "dsm-git",
						worktree: state.isWorktree
					};
				case "none": return {
					text: "无 Git 仓库",
					title: "当前会话的工作区不是 Git 仓库",
					className: "dsm-git dsm-git--muted",
					worktree: false
				};
				case "error": return {
					text: "Git 读取失败",
					title: "读取当前 Git 分支失败：" + state.message,
					className: "dsm-git dsm-git--error",
					worktree: false
				};
			}
		}
		/** The branch glyph, drawn inline so the bundle carries no icon dependency. */
		const BRANCH_GLYPH = react.createElement("svg", {
			className: "dsm-git__glyph",
			width: 13,
			height: 13,
			viewBox: "0 0 16 16",
			"aria-hidden": "true",
			focusable: "false"
		}, react.createElement("path", {
			d: "M5 4.5v7",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: 1.2,
			strokeLinecap: "round"
		}), react.createElement("circle", {
			cx: 5,
			cy: 3,
			r: 1.6,
			fill: "none",
			stroke: "currentColor",
			strokeWidth: 1.2
		}), react.createElement("circle", {
			cx: 5,
			cy: 13,
			r: 1.6,
			fill: "none",
			stroke: "currentColor",
			strokeWidth: 1.2
		}), react.createElement("circle", {
			cx: 11,
			cy: 5.5,
			r: 1.6,
			fill: "none",
			stroke: "currentColor",
			strokeWidth: 1.2
		}), react.createElement("path", {
			d: "M11 7.1c0 2.4-2.2 2.9-4.5 3.4",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: 1.2,
			strokeLinecap: "round"
		}));
		/**
		* Render one projected branch view as the composer badge element.
		* @param view - text, tooltip, modifier class, and linked-worktree marker.
		* @returns the badge element.
		*/
		function branchBadgeElement(view) {
			return react.createElement("span", {
				className: view.className,
				title: view.title,
				"aria-label": view.title
			}, BRANCH_GLYPH, react.createElement("span", { className: "dsm-git__name" }, view.text), view.worktree ? react.createElement("span", { className: "dsm-git__tag" }, "工作树") : null);
		}
		/**
		* Build the badge component for one plugin run.
		* @param runtime - the Remote face captured at apply time.
		* @returns the component to register in `conversation.input.left`.
		*/
		function createGitBranchBadge(runtime) {
			function GitBranchBadge(props) {
				const { sessionId } = props;
				const project = typeof props.useProjection === "function" ? props.useProjection : void 0;
				const hostValue = project === void 0 ? void 0 : project("workingDirectoryHost");
				const host = typeof hostValue === "object" && hostValue !== null ? hostValue : void 0;
				const hostId = typeof host?.id === "string" && host.id !== "" ? host.id : void 0;
				const projectedCwd = project === void 0 ? void 0 : project("workingDirectory");
				const sessionCwd = typeof props.useSession === "function" ? props.useSession((state) => state.cwd) : void 0;
				return branchBadgeElement(branchBadgeView(useGitBranch(runtime, sessionId, hostId === void 0 ? firstNonEmpty(projectedCwd, sessionCwd) : firstNonEmpty(host?.cwd, projectedCwd, sessionCwd), hostId)));
			}
			return GitBranchBadge;
		}
		// src/session-map/css.ts
		/**
		* The plugin's whole stylesheet, injected once per apply.
		*
		* The product has no `styles` service outside the dynamic runtime, so the
		* sheet travels as this string and `apply` owns the `<style>` element that
		* carries it.
		*
		* NOTE: this stylesheet is a template literal. Never write a backtick or a
		* dollar-brace sequence inside it, not even in a CSS comment: the first
		* backtick ends the string and the rest is parsed as JavaScript.
		*
		* @module dsh-session-map/session-map/css
		*/
		/** Every rule the overview and the canvas use, in one sheet. */
		const CSS$2 = `
.dsv-ov {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 24px 28px;
  box-sizing: border-box;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 1.6;
}
.dsv-ov--panel { padding: 14px 16px; gap: 12px; }
.dsv-ov__head { font-size: 15px; font-weight: 600; }
.dsv-ov--panel .dsv-ov__head { font-size: 14px; }
.dsv-ov__sub { color: var(--dsw-alias-label-secondary); font-size: 12px; margin-top: 2px; }
.dsv-ov__grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 12px; }
.dsv-ov--panel .dsv-ov__grid { grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 8px; }
.dsv-ov__card {
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 10px;
  padding: 12px 14px;
  background: var(--dsw-alias-bg-layer-1);
}
.dsv-ov--panel .dsv-ov__card { padding: 8px 10px; border-radius: 8px; }
.dsv-ov__cardLabel { color: var(--dsw-alias-label-secondary); font-size: 12px; margin-bottom: 6px; }
.dsv-ov--panel .dsv-ov__cardLabel { margin-bottom: 2px; }
.dsv-ov__cardValue { font-size: 20px; font-weight: 600; }
.dsv-ov--panel .dsv-ov__cardValue { font-size: 16px; }
.dsv-ov__actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.dsv-ov__button {
  appearance: none;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  border-radius: 8px;
  padding: 7px 14px;
  font-size: 13px;
  font-family: inherit;
  cursor: pointer;
}
.dsv-ov__button:hover { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
.dsv-ov__error { color: var(--dsw-alias-state-error-primary); font-size: 12px; }
.dsv-ov__foot { color: var(--dsw-alias-label-secondary); font-size: 12px; word-break: break-all; }

.dsm-launch {
  appearance: none;
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  border-radius: 8px;
  padding: 5px 10px;
  font-family: inherit;
  font-size: 12px;
  line-height: 1.2;
  white-space: nowrap;
  cursor: pointer;
}
.dsm-launch:hover { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
/* The launcher and the reason its last click failed, kept on one line. */
.dsm-launchWrap { display: inline-flex; align-items: center; gap: 6px; }

/* The composer's Git branch badge. It is a reading, not a control, so it has
   no border or hover fill; it sits in the tool row at the host's text scale. */
.dsm-git {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  max-width: 220px;
  height: 24px;
  padding: 0 4px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1;
  white-space: nowrap;
  user-select: none;
}
.dsm-git--muted { opacity: 0.72; }
.dsm-git--error .dsm-git__name { color: var(--dsw-alias-state-error-primary); }
.dsm-git__glyph { flex: 0 0 auto; display: block; opacity: 0.8; }
.dsm-git__name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}
.dsm-git__tag {
  flex: 0 0 auto;
  padding: 1px 5px;
  border: 1px solid var(--dsw-alias-brand-primary);
  border-radius: 999px;
  color: var(--dsw-alias-brand-primary);
  font-size: 10px;
  line-height: 14px;
  font-weight: 500;
}
.dsm-git--muted .dsm-git__name {
  color: var(--dsw-alias-label-secondary);
  font-weight: 400;
}

/* height:100% resolves only where the seat has a definite height (the right
   column's pane); in the conversation the parent is auto-height, so this
   collapses to auto and the panel keeps its viewport-derived basis. */
.dsm {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 20px 24px;
  box-sizing: border-box;
  height: 100%;
  min-height: 0;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
}
.dsm__bar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
/* 窄面板：工具条折成两行，开关与次要动作收进 ⋯ 面板，画布因此多出一行高度。 */
.dsm__bar--compact { flex-direction: column; align-items: stretch; gap: 8px; }
.dsm__barRow { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; }
.dsm__more { position: relative; display: inline-flex; }
.dsm__moreBtn { min-width: 34px; padding: 5px 9px; font-size: 15px; line-height: 1; }
.dsm__moreBtn[data-open='true'] { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
.dsm__popover {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  z-index: 6;
  display: flex;
  flex-direction: column;
  gap: 2px;
  box-sizing: border-box;
  min-width: 208px;
  max-width: min(264px, 72vw);
  padding: 8px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 10px;
  background: var(--dsw-alias-bg-overlay);
  box-shadow: 0 6px 20px rgb(0 0 0 / 22%);
}
.dsm__popoverBtn {
  appearance: none;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  padding: 7px 10px;
  font-family: inherit;
  font-size: 12px;
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
}
.dsm__popoverBtn:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-brand-primary); }
.dsm__popoverNote { padding: 2px 10px 6px; color: var(--dsw-alias-label-secondary); font-size: 11px; white-space: normal; }
.dsm__popoverSep { height: 0.5px; margin: 4px 2px; background: var(--dsw-alias-border-l2); }
.dsm__zoom { display: inline-flex; align-items: center; gap: 4px; }
.dsm__zoomValue { min-width: 52px; text-align: center; font-variant-numeric: tabular-nums; }
.dsm[data-compact='true'] { padding: 12px 12px 18px; gap: 10px; }
/* 手机上的画布高度跟着动态视口走：地址栏收起时不会留一条空白。 */
.dsm[data-compact='true'] .dsm__panel {
  height: clamp(320px, 62vh, 760px);
  height: clamp(320px, 62dvh, 760px);
  min-height: 320px;
}
.dsv-ov[data-compact='true'] { padding: 16px; gap: 14px; }
.dsv-ov--panel[data-compact='true'] { padding: 12px; gap: 10px; }
.dsv-ov[data-compact='true'] .dsv-ov__grid { grid-template-columns: repeat(auto-fill, minmax(128px, 1fr)); gap: 8px; }
.dsv-ov[data-compact='true'] .dsv-ov__card { padding: 10px 12px; }
.dsv-ov[data-compact='true'] .dsv-ov__cardValue { font-size: 18px; }
.dsm__title { font-size: 15px; font-weight: 600; }
.dsm__meta { color: var(--dsw-alias-label-secondary); font-size: 12px; }
.dsm__error { color: var(--dsw-alias-state-error-primary); font-size: 11px; }
.dsm__spacer { flex: 1 1 auto; }
.dsm__btn {
  appearance: none;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  border-radius: 8px;
  padding: 5px 11px;
  font-size: 12px;
  font-family: inherit;
  cursor: pointer;
  min-width: 32px;
}
.dsm__btn:hover { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
.dsm__toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  user-select: none;
}
/* The canvas-scope switch: one segmented control whose active option is filled,
   because "which Sessions am I looking at" is a state the bar has to state. */
.dsm__seg {
  display: inline-flex;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  overflow: hidden;
}
.dsm__segBtn {
  appearance: none;
  border: 0;
  border-radius: 0;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  padding: 5px 10px;
  font-family: inherit;
  font-size: 12px;
  line-height: 1.2;
  white-space: nowrap;
  cursor: pointer;
}
.dsm__segBtn + .dsm__segBtn { border-left: 1px solid var(--dsw-alias-border-l2); }
.dsm__segBtn:hover { color: var(--dsw-alias-brand-primary); }
.dsm__segBtn[data-active='true'] {
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-brand-primary);
  font-weight: 600;
}
/* A neutral explanation in the toolbar, next to the error text it is not. */
.dsm__note { color: var(--dsw-alias-label-secondary); font-size: 11px; }
/* The retry control sits inside the failure note, so it stays inline and keeps
   the note's height instead of adding another toolbar button. */
.dsm__retry {
  appearance: none;
  margin-left: 6px;
  padding: 1px 7px;
  border: 1px solid currentColor;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  font-family: inherit;
  font-size: 11px;
  line-height: 1.5;
  cursor: pointer;
}
.dsm__retry:hover { color: var(--dsw-alias-brand-primary); }
/* The keyboard affordance keeps the shortcut list out of the toolbar until it
   is asked for: one glyph, and a panel anchored under it. */
.dsm__help { position: relative; display: inline-flex; }
.dsm__helpBtn { display: inline-flex; align-items: center; justify-content: center; padding: 5px 8px; }
.dsm__helpBtn[data-open='true'] { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
.dsm__helpPanel {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  z-index: 5;
  display: flex;
  flex-direction: column;
  gap: 3px;
  box-sizing: border-box;
  min-width: 208px;
  padding: 9px 11px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 10px;
  background: var(--dsw-alias-bg-overlay);
  box-shadow: 0 6px 20px rgb(0 0 0 / 22%);
}
.dsm__helpRow { display: flex; align-items: baseline; gap: 10px; font-size: 11px; line-height: 1.6; }
.dsm__helpKey { flex: 0 0 auto; min-width: 92px; color: var(--dsw-alias-label-primary); font-weight: 600; }
.dsm__helpText { color: var(--dsw-alias-label-secondary); }
/* flex-basis stays the viewport clamp; flex-grow claims whatever the seat has
   left over, so a tall right column gets a tall canvas. */
.dsm__panel {
  position: relative;
  flex: 1 1 auto;
  height: clamp(380px, 60vh, 760px);
  min-height: 380px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: var(--dsw-alias-bg-base);
  overflow: hidden;
  cursor: grab;
  touch-action: none;
  -webkit-user-select: none;
  user-select: none;
}
.dsm__panel[data-dragging='true'] { cursor: grabbing; }
.dsm__stage { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
.dsm__svg { position: absolute; left: 0; top: 0; overflow: visible; pointer-events: none; }
.dsm__edge { fill: none; stroke: var(--dsw-alias-border-l2); stroke-width: 1.5; }
.dsm__edge--chain { stroke: var(--dsw-alias-border-l2); }
.dsm__edge--fork { stroke: var(--dsw-alias-border-l2); }
.dsm__edge--sub { stroke-dasharray: 4 4; }
.dsm__caption {
  position: absolute;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--dsw-alias-label-secondary);
  white-space: nowrap;
}
/* border-l2 is the theme's stronger neutral line; unselected cards need it to
   read as cards at all against the canvas. The left stripe is the Session's own
   colour, so a chain of own turns reads as one line. */
.dsm__node {
  position: absolute;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 1px;
  box-sizing: border-box;
  padding: 5px 9px 5px 11px;
  border: 1.5px solid var(--dsw-alias-border-l2);
  border-left: 3px solid var(--dsm-tone, var(--dsw-alias-border-l2));
  border-radius: 9px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
  overflow: hidden;
}
.dsm__node:hover {
  border-color: var(--dsw-alias-brand-primary);
  border-left-color: var(--dsm-tone, var(--dsw-alias-brand-primary));
}
.dsm__node[data-current='true'] {
  border-color: var(--dsw-alias-brand-primary);
  border-left-color: var(--dsm-tone, var(--dsw-alias-brand-primary));
  box-shadow: 0 0 0 1.5px var(--dsw-alias-brand-primary);
}
/* The inherited prefix of the current Session stays visible as context without
   competing with the Session's own strong ring. */
.dsm__node[data-on-current-path='true'] {
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, var(--dsw-alias-border-l2));
  border-left-color: var(--dsm-tone, var(--dsw-alias-border-l2));
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 5%, var(--dsw-alias-bg-layer-1));
}
.dsm__node[data-subagent='true'] { border-style: dashed; }
.dsm__node[data-menu='true'] {
  border-color: var(--dsw-alias-brand-primary);
  border-left-color: var(--dsm-tone, var(--dsw-alias-brand-primary));
}
/* A Session with no own turn still gets a place in the tree: its label is the
   whole card, and the dashed edge says this is an anchor rather than a turn. */
.dsm__node[data-kind='head'] {
  border-style: dashed;
  background: var(--dsw-alias-bg-layer-2);
}
.dsm__tagRow {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  padding-right: 34px;
}
.dsm__tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  padding: 0 6px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--dsm-tone, var(--dsw-alias-border-l2)) 16%, transparent);
  color: var(--dsm-tone, var(--dsw-alias-label-secondary));
  font-size: 10px;
  font-weight: 600;
  line-height: 16px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dsm__tagText {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsm__tagNote {
  color: var(--dsw-alias-label-secondary);
  font-size: 9px;
  white-space: nowrap;
}
.dsm__prompt {
  display: block;
  padding-right: 34px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 15px;
}
.dsm__node[data-kind='head'] .dsm__prompt { color: var(--dsw-alias-label-secondary); }
.dsm__branch {
  position: absolute;
  top: 4px;
  right: 6px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font-size: 9px;
  line-height: 13px;
  white-space: nowrap;
}
/* Eight stable session tones. The tag tints itself with the tone and the card's
   left stripe carries it down the Session's own chain. */
.dsm__node[data-tone='0'] { --dsm-tone: #4f7cff; }
.dsm__node[data-tone='1'] { --dsm-tone: #2aa889; }
.dsm__node[data-tone='2'] { --dsm-tone: #c26a2e; }
.dsm__node[data-tone='3'] { --dsm-tone: #9a5cd0; }
.dsm__node[data-tone='4'] { --dsm-tone: #c94f75; }
.dsm__node[data-tone='5'] { --dsm-tone: #6b8e23; }
.dsm__node[data-tone='6'] { --dsm-tone: #3f8fa8; }
.dsm__node[data-tone='7'] { --dsm-tone: #8a6d3b; }
/* One folded straight run: the plus count that opens the middle again. It sits
   on the straight chain edge between the run's kept head and tail. */
.dsm__marker {
  position: absolute;
  display: block;
  box-sizing: border-box;
  padding: 0 10px;
  line-height: 20px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 10px;
  font-weight: 600;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  cursor: pointer;
}
.dsm__marker:hover { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
/* The node's action popover. It lives outside the zoom transform, so its text
   stays legible at any canvas scale; its coordinates are derived from the
   target's screen position on every render, which keeps it pinned while
   panning. */
.dsm__menu {
  position: absolute;
  z-index: 3;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  padding: 6px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 10px;
  background: var(--dsw-alias-bg-overlay);
  box-shadow: 0 6px 20px rgb(0 0 0 / 22%);
}
.dsm__menuTitle {
  padding: 2px 6px 6px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dsm__menuItem {
  appearance: none;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  padding: 6px 8px;
  font-family: inherit;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}
.dsm__menuItem:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-brand-primary); }
.dsm__menuNote {
  padding: 2px 8px 4px;
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
  line-height: 1.5;
}
.dsm__dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-label-secondary); flex: 0 0 auto; }
.dsm__dot[data-state='running'] { background: var(--dsw-alias-state-success-primary); }
.dsm__dot[data-state='completed'] { background: var(--dsw-alias-state-warn-primary); }
.dsm__empty {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
}

/* 触屏：命中尺寸抬到 32px，弹出面板的行更高；鼠标上的密度保持不变。 */
@media (hover: none), (pointer: coarse) {
  .dsm__btn, .dsm__segBtn, .dsm__retry { min-height: 32px; }
  .dsm__segBtn { padding: 5px 12px; }
  .dsm__toggle { min-height: 32px; }
  .dsm__toggle input { width: 16px; height: 16px; }
  .dsm__menuItem { padding: 10px 10px; }
  .dsm__popoverBtn { padding: 10px 12px; }
  .dsm__marker { line-height: 24px; }
  .dsv-ov__button { min-height: 36px; }
  /* 输入框左侧的分支徽章给输入框留出宽度。 */
  .dsm-git { max-width: 140px; font-size: 13px; }
}
`;
		// src/session-map/constants.ts
		/**
		* Session map constants: the two right-sidebar tab type ids, the turn-tree
		* canvas geometry, and the per-edge-kind stylesheet classes.
		*
		* The type ids carry this package's own namespace rather than the dynamic
		* runtime's `dynamic.` prefix: a tab type's `id` is the key its body registers
		* under in `sidebar.right.pane.tab`, so it has to stay unique across every
		* package that contributes one. The `kind` values are the discriminators
		* `sidebarRight.openTab` names and are deliberately unchanged.
		*
		* @module dsh-session-map/session-map/constants
		*/
		/** Kind (the `openTab` discriminator) of the plain Session overview page. */
		const OVERVIEW_KIND = "session-overview";
		/** Tab-type id the overview body registers under. */
		const OVERVIEW_TYPE_ID = "dsh-session-map.overview";
		/** Kind (the `openTab` discriminator) of the turn-tree canvas page. */
		const MAP_KIND = "session-map";
		/** Tab-type id the canvas body registers under. */
		const MAP_TYPE_ID = "dsh-session-map.map";
		/** Lowest canvas scale the toolbar and the wheel will reach. */
		const MIN_ZOOM = .15;
		/** Canvas scale the toolbar reports as 100%. */
		const BASE_ZOOM = 1.4;
		/** Highest canvas scale the toolbar and the wheel will reach. */
		const MAX_ZOOM = 2.8;
		/** Scale one pixel of wheel delta multiplies the canvas by. */
		const WHEEL_ZOOM_BASE = 1.02;
		/** Largest scale change one wheel event may apply on its own. */
		const WHEEL_ZOOM_MAX_STEP = 1.25;
		/** Stylesheet class per edge kind. */
		const EDGE_CLASS = {
			chain: "dsm__edge dsm__edge--chain",
			fork: "dsm__edge dsm__edge--fork",
			sub: "dsm__edge dsm__edge--sub"
		};
		// src/session-map/forks.ts
		/**
		* Shared wire contract for the plugin's fork ledger, plus the browser side of
		* it.
		*
		* A current Harness forks each child into an independent seeded Session and
		* keeps no source id anywhere — not in the header, not in an event, not in the
		* `session/created` payload — so no Host signal can name a fork's parent. The
		* call that creates it still names the source, though: both the shipped
		* conversation "fork here" action and this plugin's BTW go through the public
		* client `sessions.fork({ sessionId, atSeq })`. This ledger is the plugin's own
		* observation layer: the browser half wraps that call (`./fork-recorder`),
		* remembers `source -> child` locally, and reports it to the Host route family
		* here, where it is persisted so every tab, restart, and later page shares one
		* authoritative edge set.
		*
		* The ledger never replaces the prefix inference in `./graph`; it is consulted
		* first because an observed fork is exact, and the inference stays as the
		* fallback for forks made before this ledger existed, by another DSH instance,
		* or by a host-internal path that never touches the client service.
		*
		* The read is optional on the Host side too: a composition without the route
		* answers an empty set and the canvas keeps the inferred lineage.
		*
		* @module dsh-session-map/session-map/forks
		*/
		/** Route family shared by the Host ledger routes and the browser half. */
		const SESSION_FORK_ROUTE = "/plugin-session-forks";
		/**
		* Extract the child -> parent edges from one unknown ledger body.
		*
		* Every field is re-checked: the body is wire data, and a truncated or foreign
		* answer must degrade to "no observed forks" instead of throwing. The last
		* record for a child wins, mirroring the Host's own merge rule.
		* @param value - parsed response body.
		* @returns parent id by child id; empty when the body carries none.
		*/
		function forkParentsFromEnvelope(value) {
			const envelope = typeof value === "object" && value !== null ? value : void 0;
			const forks = envelope === void 0 ? void 0 : envelope.forks;
			if (!Array.isArray(forks)) return {};
			const parents = {};
			for (const raw of forks) {
				if (typeof raw !== "object" || raw === null) continue;
				const childId = raw.childId;
				const parentId = raw.parentId;
				if (typeof childId !== "string" || childId === "") continue;
				if (typeof parentId !== "string" || parentId === "" || parentId === childId) continue;
				parents[childId] = parentId;
			}
			return parents;
		}
		/** Edges this page observed itself; newer than any read and never overwritten by one. */
		const observed = {};
		/** Edges the Host ledger last answered. */
		let fetched = {};
		/** Merged view, rebuilt only after a change. */
		let snapshot = {};
		/** Whether {@link snapshot} predates the latest change. */
		let stale = true;
		/** One in-flight ledger read shared by every mounted canvas. */
		let inflight$1;
		/** Mounted readers to wake after a change. */
		const listeners = /* @__PURE__ */ new Set();
		/** Rebuild the merged snapshot after a change and wake the mounted readers. */
		function changed() {
			stale = true;
			for (const listener of listeners) try {
				listener();
			} catch {}
		}
		/**
		* Read the current child -> parent edge map.
		*
		* A locally observed edge wins over the same child in a ledger read: the page
		* that made the fork knows it before the Host round-trip can land.
		* @returns the merged, reference-stable edge map.
		*/
		function currentForkParents() {
			if (stale) {
				snapshot = Object.freeze({
					...fetched,
					...observed
				});
				stale = false;
			}
			return snapshot;
		}
		/**
		* Observe one change in the merged edge map.
		* @param listener - callback run after each change.
		* @returns the unsubscribe function.
		*/
		function subscribeSessionForks(listener) {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		}
		/**
		* Remember one edge on this page without waiting for the Host.
		* @param request - the observed fork edge.
		*/
		function rememberFork(request) {
			observed[request.childId] = request.parentId;
			changed();
		}
		/**
		* Report one observed fork: remember it locally and persist it through the
		* Host ledger. Persistence is best-effort; a missing route or a failed request
		* only costs the next page its exact edge, which the inference then recovers.
		* @param request - the observed fork edge.
		*/
		function recordFork(request) {
			if (currentForkParents()[request.childId] === request.parentId) return;
			rememberFork(request);
			try {
				fetch(new URL(`${SESSION_FORK_ROUTE}/record`, document.baseURI), {
					method: "POST",
					headers: {
						"content-type": "application/json",
						accept: "application/json"
					},
					body: JSON.stringify(request)
				}).catch(() => {});
			} catch {}
		}
		/**
		* Read the Host ledger and merge it into the page's edge map.
		*
		* Concurrent callers share one request. A failure leaves the previous edges in
		* place, so a transient Host restart never clears what the page already knows.
		* @returns completion of the read.
		*/
		function refreshSessionForks() {
			if (inflight$1 !== void 0) return inflight$1;
			const request = (async () => {
				try {
					const response = await fetch(new URL(`${SESSION_FORK_ROUTE}/state`, document.baseURI), {
						method: "GET",
						headers: { accept: "application/json" }
					});
					if (!response.ok) return;
					fetched = forkParentsFromEnvelope(await response.json());
					changed();
				} catch {} finally {
					inflight$1 = void 0;
				}
			})();
			inflight$1 = request;
			return request;
		}
		// src/session-map/fork-recorder.ts
		/**
		* Key under which a service instance carries its wrapper. A registered Symbol
		* survives an HMR module reload, so a new incarnation finds the wrapper the old
		* one left instead of stacking a second one.
		*/
		const RECORDER_KEY = Symbol.for("@xiguazhiprince/dsh-session-map/fork-recorder");
		/**
		* Look up one optional service through the context's untyped lookup.
		* @param ctx - browser context.
		* @param name - service key.
		* @returns the service, or undefined when absent.
		*/
		function lookup$3(ctx, name) {
			const found = ctx.get(name);
			return found === void 0 ? void 0 : found;
		}
		/**
		* Install the fork recorder on the client Session service.
		*
		* Call from a browser context that provides `sessions`; a composition without
		* it, or a build whose service no longer exposes `fork`, keeps every other seat
		* and simply records nothing.
		* @param ctx - browser context carrying the Session service.
		*/
		function installForkRecorder(ctx) {
			const sessions = lookup$3(ctx, "sessions");
			if (sessions === void 0 || typeof sessions.fork !== "function") return;
			const host = sessions;
			const existing = host[RECORDER_KEY];
			if (typeof existing === "object" && existing !== null) {
				const recorder = existing;
				recorder.count += 1;
				ctx.effect(() => () => {
					release(sessions, recorder);
				}, "session-map: fork recorder");
				return;
			}
			const original = sessions.fork;
			const wrapped = function fork(request) {
				const sourceId = typeof request.sessionId === "string" && request.sessionId !== "" ? request.sessionId : void 0;
				const atSeq = typeof request.atSeq === "number" && Number.isFinite(request.atSeq) ? request.atSeq : void 0;
				return Promise.resolve(original.call(this, request)).then((childId) => {
					if (sourceId !== void 0 && typeof childId === "string" && childId !== "" && childId !== sourceId) recordFork({
						childId,
						parentId: sourceId,
						...atSeq === void 0 ? {} : { atSeq }
					});
					return childId;
				});
			};
			const recorder = {
				original,
				wrapped,
				count: 1
			};
			try {
				sessions.fork = wrapped;
				host[RECORDER_KEY] = recorder;
			} catch {
				return;
			}
			ctx.effect(() => () => {
				release(sessions, recorder);
			}, "session-map: fork recorder");
		}
		/**
		* Drop one installer and restore the original method after the last one leaves.
		* @param sessions - the wrapped service instance.
		* @param recorder - the wrapper this installer owns.
		*/
		function release(sessions, recorder) {
			recorder.count -= 1;
			if (recorder.count > 0) return;
			const host = sessions;
			if (host[RECORDER_KEY] !== recorder) return;
			try {
				delete host[RECORDER_KEY];
				if (sessions.fork === recorder.wrapped) sessions.fork = recorder.original;
			} catch {}
		}
		// src/session-map/flags.ts
		/**
		* Plugin-run flags: state that outlives one mounted View.
		*
		* Both seats (the Conversation tab and the right column's tab) are
		* session-scoped, so switching Session unmounts the View and would re-run a
		* `React.useState` initializer. A flag lives on the plugin run instead, and its
		* subscription keeps two simultaneously mounted instances in step.
		*
		* @module dsh-session-map/session-map/flags
		*/
		/**
		* A flag that belongs to the plugin run, not to one mounted View.
		* @param initial - value before the first change.
		* @returns getter, setter, and subscribe.
		*/
		function createFlag(initial) {
			let value = initial;
			const listeners = /* @__PURE__ */ new Set();
			return {
				get: () => value,
				set: (next) => {
					if (next === value) return;
					value = next;
					for (const listener of [...listeners]) listener();
				},
				subscribe: (listener) => {
					listeners.add(listener);
					return () => {
						listeners.delete(listener);
					};
				}
			};
		}
		/**
		* Read one plugin-run flag as component state.
		* @param flag - the flag created in the plugin body.
		* @returns current value and a setter.
		*/
		function useFlag(flag) {
			const [value, setValue] = react.useState(flag.get());
			react.useEffect(() => flag.subscribe(() => {
				setValue(flag.get());
			}), []);
			return [value, (next) => {
				flag.set(next);
			}];
		}
		/**
		* Copy a Set with one id added or removed.
		* @param set - the set to copy.
		* @param id - the member to add or remove.
		* @param present - whether the member belongs in the copy.
		* @returns a new set; the input is left alone.
		*/
		function withMember(set, id, present) {
			const next = new Set(set);
			if (present) next.add(id);
			else next.delete(id);
			return next;
		}
		// src/ui/measure.ts
		/**
		* 按测量结果排版的 hook。
		*
		* 面板宽度不跟着视口走（右侧栏在桌面上可以只有 300px），所以窄屏分档必须量出来。服务端渲染（测试与静态渲染）没有布局，返回宽屏值，页面按宽屏结构输出；浏览器里在同步布局阶段先量一次，首帧就是真实宽度，之后交给 ResizeObserver。
		*
		* 可选参数 `override` 是测试与排版审计用的显式宽度：组件把它从 props 透传进来，服务端渲染就能按指定宽度输出窄屏结构。
		*
		* @module dsh-session-map/ui/measure
		*/
		/** 服务端渲染使用的宽度：按宽屏结构输出。 */
		const SSR_WIDTH = 1200;
		const useIsomorphicLayoutEffect = typeof window === "undefined" ? react.useEffect : react.useLayoutEffect;
		/**
		* 量一个元素的宽度。
		* @param override - 测试与审计用的指定宽度，省略时按真实测量。
		* @returns 挂到被量元素上的 ref 与当前宽度。
		*/
		function useElementWidth(override) {
			const ref = react.useRef(null);
			const [measured, setMeasured] = react.useState(typeof ResizeObserver === "undefined" ? SSR_WIDTH : 0);
			useIsomorphicLayoutEffect(() => {
				if (override !== void 0) return void 0;
				const element = ref.current;
				if (element === null) return void 0;
				const apply = (next) => {
					if (next <= 0) return;
					const rounded = Math.round(next);
					setMeasured((current) => current === rounded ? current : rounded);
				};
				apply(element.getBoundingClientRect().width);
				if (typeof ResizeObserver === "undefined") return void 0;
				const observer = new ResizeObserver((entries) => {
					const entry = entries[0];
					if (entry === void 0) return;
					apply(entry.contentRect.width);
				});
				observer.observe(element);
				return () => {
					observer.disconnect();
				};
			}, [override]);
			return {
				ref,
				width: override ?? measured
			};
		}
		/**
		* 量页面从自身顶边到最近一个可滚动祖先底边的可用高度。
		*
		* 对话页签没有固定高度的祖先，页面要么自己算高度（MCP 页需要把详情栏做成唯一滚动区），要么交给外层滚动。前者要一个准确的高度，写死底部余量在手机上会被更高的输入栏吃掉。找不到可滚动祖先时返回 `null`，由调用方退回视口高度。
		* @param ref - 页面根节点。
		* @returns 可用高度，量不到时为 null。
		*/
		function useFillHeight(ref) {
			const [height, setHeight] = react.useState(null);
			useIsomorphicLayoutEffect(() => {
				const element = ref.current;
				if (element === null) return void 0;
				const view = element.ownerDocument.defaultView;
				if (view === null) return void 0;
				const measure = () => {
					const top = element.getBoundingClientRect().top;
					let bottom = view.innerHeight;
					let node = element.parentElement;
					while (node !== null) {
						const style = view.getComputedStyle(node);
						if (/(auto|scroll|overlay)/.test(style.overflowY)) {
							bottom = node.getBoundingClientRect().bottom;
							break;
						}
						node = node.parentElement;
					}
					const available = Math.floor(bottom - top);
					setHeight((current) => current === available ? current : available);
				};
				measure();
				view.addEventListener("resize", measure);
				const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
				observer?.observe(element);
				return () => {
					view.removeEventListener("resize", measure);
					observer?.disconnect();
				};
			}, [ref]);
			return height;
		}
		// src/agent-instructions/model.ts
		/**
		* Shared vocabulary for the Agent instructions (AGENTS.md) tab.
		*
		* The product's `@deepseek-ai/dsh-agent-instructions` plugin discovers
		* instruction files in a fixed, documented order and injects them into the
		* model prompt from broadest to most specific:
		*
		* 1. user-global candidates — `~/.dsh/AGENTS.md` and `~/.agents/AGENTS.md`,
		*    which form one candidate group for duplicate suppression;
		* 2. the project chain — every directory from the resolved project root down to
		*    the Session's current directory, each contributing `AGENTS.md`,
		*    `CLAUDE.md`, then the local overlays `AGENTS.local.md` and
		*    `CLAUDE.local.md`.
		*
		* A project root is the nearest ancestor of the Session cwd that holds the
		* `.git` marker (the product's default marker), falling back to the cwd itself.
		* Mutually identical files within one candidate group are rendered once, so a
		* symlinked or byte-copied sibling does not repeat in the prompt.
		*
		* This module owns the wire vocabulary and the pure assembly rules both halves
		* use. It stays platform-neutral — no Node imports — because the browser bundle
		* imports it too: the Host half walks the filesystem and reads contents, then
		* hands the discovered rows here, and the browser half renders the assembled
		* state and the editor.
		*
		* @module dsh-session-map/agent-instructions/model
		*/
		/** Route family shared by the Host routes and the browser tab. */
		const AGENT_INSTRUCTIONS_ROUTE = "/plugin-agent-instructions";
		/** Largest instruction file this surface reads or writes, matching the product's source cap. */
		const INSTRUCTION_FILE_MAX_BYTES = 1048576;
		/**
		* Every candidate in the state, user roots first, in injection order.
		* @param state - assembled state.
		* @returns the flattened, read-only list.
		*/
		function allInstructionFiles(state) {
			return [...state.userRoots.map((root) => root.file), ...state.levels.flatMap((level) => [...level.files])];
		}
		/**
		* Find one candidate by its stable id.
		* @param state - assembled state.
		* @param id - candidate identity from the wire.
		* @returns the matching row, or `undefined`.
		*/
		function findInstructionFile(state, id) {
			return allInstructionFiles(state).find((file) => file.id === id);
		}
		/**
		* Render one byte count the way the file rows show it.
		* @param size - byte count, or `null` when unknown.
		* @returns `—` for an unknown size, bytes below 1 KiB, else one decimal of KiB/MiB.
		*/
		function formatInstructionBytes(size) {
			if (size === null) return "—";
			if (size < 1024) return `${size} B`;
			if (size < 1048576) return `${(size / 1024).toFixed(1)} KiB`;
			return `${(size / 1048576).toFixed(1)} MiB`;
		}
		/** Whether an unknown value is a plain object record. */
		function isRecord(value) {
			return typeof value === "object" && value !== null && !Array.isArray(value);
		}
		/** Read one string field, or `undefined` when absent or malformed. */
		function readString(source, key) {
			const value = source[key];
			return typeof value === "string" ? value : void 0;
		}
		/** Read one non-negative integer field, or `null` when absent or malformed. */
		function readSize(source, key) {
			const value = source[key];
			return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
		}
		/**
		* Coerce one wire candidate into the summary shape.
		* @param value - untrusted wire value.
		* @returns the summary, or `undefined` when required identity fields are missing.
		*/
		function readSummary(value) {
			if (!isRecord(value)) return void 0;
			const id = readString(value, "id");
			const levelId = readString(value, "levelId");
			const name = readString(value, "name");
			const displayPath = readString(value, "displayPath");
			const absolutePath = readString(value, "absolutePath");
			if (id === void 0 || levelId === void 0 || name === void 0) return void 0;
			if (displayPath === void 0 || absolutePath === void 0) return void 0;
			const scope = value.scope === "user" || value.scope === "project" ? value.scope : "project";
			const variant = value.variant === "local" ? "local" : "base";
			const order = typeof value.order === "number" && Number.isInteger(value.order) && value.order > 0 ? value.order : void 0;
			const duplicateOf = readString(value, "duplicateOf");
			const skipped = value.skipped === "too-large" || value.skipped === "unreadable" ? value.skipped : void 0;
			return {
				id,
				scope,
				levelId,
				name,
				variant,
				displayPath,
				absolutePath,
				exists: value.exists === true,
				size: readSize(value, "size"),
				modifiedAt: readString(value, "modifiedAt") ?? null,
				...order === void 0 ? {} : { order },
				...duplicateOf === void 0 ? {} : { duplicateOf },
				...skipped === void 0 ? {} : { skipped }
			};
		}
		/**
		* Turn one wire failure into a client error.
		* @param envelope - response body carrying the failure.
		* @returns the error to throw.
		*/
		function failureFrom(envelope) {
			if (isRecord(envelope.error)) {
				const code = readString(envelope.error, "code") ?? "internal";
				const message = readString(envelope.error, "message") ?? "指令读取失败";
				return /* @__PURE__ */ new Error(`${code}: ${message}`);
			}
			return /* @__PURE__ */ new Error("指令读取失败：Host 没有返回失败原因");
		}
		/**
		* Read a successful state out of a route envelope.
		* @param envelope - parsed response body.
		* @returns the assembled state.
		* @throws Error carrying the Host failure code and message otherwise.
		*/
		function stateFromEnvelope$3(envelope) {
			if (envelope.ok !== true) throw failureFrom(envelope);
			const value = envelope.state;
			if (!isRecord(value)) throw new Error("internal: Host 返回的指令状态格式不正确");
			const sessionId = readString(value, "sessionId");
			const cwd = readString(value, "cwd");
			const cwdDisplay = readString(value, "cwdDisplay");
			const project = isRecord(value.project) ? value.project : void 0;
			const projectRoot = project === void 0 ? void 0 : readString(project, "root");
			const projectDisplay = project === void 0 ? void 0 : readString(project, "display");
			if (sessionId === void 0 || cwd === void 0 || cwdDisplay === void 0) throw new Error("internal: Host 返回的指令状态格式不正确");
			if (projectRoot === void 0 || projectDisplay === void 0) throw new Error("internal: Host 返回的指令状态格式不正确");
			const userRoots = [];
			for (const raw of Array.isArray(value.userRoots) ? value.userRoots : []) {
				if (!isRecord(raw)) continue;
				const id = readString(raw, "id");
				const title = readString(raw, "title");
				const home = readString(raw, "home");
				const file = readSummary(raw.file);
				if (id === void 0 || title === void 0 || home === void 0 || file === void 0) continue;
				if (id !== "user:dsh-home" && id !== "user:agents-home") continue;
				userRoots.push({
					id,
					title,
					home,
					file
				});
			}
			const levels = [];
			for (const raw of Array.isArray(value.levels) ? value.levels : []) {
				if (!isRecord(raw)) continue;
				const id = readString(raw, "id");
				const title = readString(raw, "title");
				const relativeDir = readString(raw, "relativeDir");
				const absolutePath = readString(raw, "absolutePath");
				if (id === void 0 || title === void 0 || relativeDir === void 0) continue;
				if (absolutePath === void 0) continue;
				const files = [];
				for (const file of Array.isArray(raw.files) ? raw.files : []) {
					const summary = readSummary(file);
					if (summary !== void 0) files.push(summary);
				}
				levels.push({
					id,
					title,
					relativeDir,
					absolutePath,
					files
				});
			}
			const effectiveCount = typeof value.effectiveCount === "number" && Number.isInteger(value.effectiveCount) ? value.effectiveCount : 0;
			return {
				sessionId,
				cwd,
				cwdDisplay,
				project: {
					root: projectRoot,
					display: projectDisplay,
					hasMarker: project?.hasMarker === true
				},
				userRoots,
				levels,
				effectiveCount,
				generatedAt: readString(value, "generatedAt") ?? (/* @__PURE__ */ new Date()).toISOString()
			};
		}
		/**
		* Read one file body out of a route envelope.
		* @param envelope - parsed response body.
		* @returns the file summary plus content.
		* @throws Error carrying the Host failure code and message otherwise.
		*/
		function fileFromEnvelope(envelope) {
			if (envelope.ok !== true) throw failureFrom(envelope);
			const summary = readSummary(envelope.file);
			const source = isRecord(envelope.file) ? envelope.file : void 0;
			const content = source === void 0 ? void 0 : readString(source, "content");
			const sha1 = source === void 0 ? void 0 : readString(source, "sha1");
			if (summary === void 0 || content === void 0 || sha1 === void 0) throw new Error("internal: Host 返回的文件内容格式不正确");
			return {
				...summary,
				content,
				sha1
			};
		}
		/**
		* Read one written-file body out of a route envelope.
		* @param envelope - parsed response body.
		* @returns the file summary plus content and digest.
		* @throws Error carrying the Host failure code and message otherwise.
		*/
		function writeFromEnvelope(envelope) {
			return fileFromEnvelope({
				ok: envelope.ok,
				file: envelope.file,
				error: envelope.error
			});
		}
		/**
		* Throw the failure carried by a delete envelope.
		* @param envelope - parsed response body.
		*/
		function checkDeleteEnvelope(envelope) {
			if (envelope.ok !== true) throw failureFrom(envelope);
		}
		// src/agent-instructions/client.ts
		/** Fixed UI copy; the plugin is Chinese-first like its other seats. */
		const COPY$5 = {
			title: "指令",
			description: "AGENTS.md 会按「用户级 → 项目根 → 当前目录」的顺序注入；越靠下的文件越具体，会覆盖上面同主题的说明。",
			refresh: "刷新",
			refreshing: "读取中…",
			loading: "正在读取指令文件…",
			retry: "重试",
			updatedPrefix: "更新于 ",
			contextCwd: "会话目录",
			contextProject: "项目根",
			noMarker: "没有找到 .git 项目标记，只列会话目录这一层。",
			userSection: "用户级",
			userHint: "对所有项目生效；两处内容相同时只注入一份。",
			projectSection: "项目级",
			projectHint: "从项目根到会话目录逐层读取；同一目录内先读 AGENTS.md / CLAUDE.md，再读 .local.md 覆盖文件。",
			effectivePrefix: "生效 ",
			effectiveSuffix: " 个文件",
			empty: "还没有任何指令文件。用户级对所有项目生效；项目级只影响这个项目。",
			staleFailure: "本次刷新失败，下面仍是上一次读到的结果。",
			openFailure: "打开指令文件失败。",
			previewTitle: "预览",
			previewLabel: "指令预览",
			previewEmpty: "点击左侧文件，在这里预览内容。",
			previewEmptyHint: "预览是只读的；需要修改时点「编辑」。",
			previewLoading: "正在读取…",
			previewMissing: "尚未创建。点「新建」创建这个文件。",
			previewEmptyFile: "（空文件）",
			previewFailurePrefix: "预览读取失败：",
			chainPrefix: "注入顺序：",
			chainSeparator: " → ",
			noMarkerTitle: "会话目录",
			projectRoot: "项目根",
			local: "本地覆盖",
			missing: "未创建",
			notCreatedMeta: "尚未创建",
			tooLarge: "超过 1 MiB，未注入",
			unreadable: "无法读取",
			edit: "编辑",
			create: "新建",
			reading: "读取中…",
			back: "← 返回列表",
			save: "保存",
			saving: "保存中…",
			revert: "还原",
			delete: "删除文件",
			editorLabel: "编辑指令文件",
			editorPlaceholder: "支持 Markdown；保存后会按上面的注入顺序生效。",
			editorNote: "创建文件 · 保存后会出现在注入顺序里。",
			savedPrefix: "已保存 · ",
			conflict: "文件已被外部修改，请重新加载后再保存。",
			reload: "重新加载"
		};
		/**
		* Absolute request URL on the page's own origin.
		*
		* The same string is used under the server renderer and in tests, where no
		* `document` exists, so the relative path is the fallback.
		* @param path - route path beginning with `/`.
		* @returns the absolute URL in a browser page, the path otherwise.
		*/
		function routeUrl$2(path) {
			const base = typeof document === "undefined" ? void 0 : document.baseURI;
			return base === void 0 ? path : new URL(path, base).toString();
		}
		/** Whether an unknown thrown value is an abort of a caller-owned request. */
		function isAbortError$5(error) {
			return typeof error === "object" && error !== null && error.name === "AbortError";
		}
		/**
		* Whether one request ended because its caller cancelled it.
		* @param signal - the caller's signal.
		* @param error - the thrown value, if any.
		* @returns true for an explicit abort signal or an `AbortError`.
		*/
		function aborted$1(signal, error) {
			return signal.aborted || isAbortError$5(error);
		}
		/**
		* Untyped body to one envelope type after a shape guard.
		*
		* The model's parsers validate every field they read; this guard only keeps a
		* JSON scalar from crashing the parser with a property access.
		* @param body - parsed response body.
		* @returns the body as the requested envelope.
		* @throws Error when the body is not an object.
		*/
		function envelopeOf$1(body) {
			if (typeof body !== "object" || body === null) throw new Error("Host 返回的指令数据格式不正确");
			return body;
		}
		/**
		* Fetch one Host route and decode its JSON body.
		*
		* An empty body is a Host that answered without data; a body that is not JSON
		* is a broken route, and both carry the status so the failure is diagnosable.
		* An abort is rethrown untouched — it is the caller's own cancellation, never a
		* Host failure — and callers check `signal.aborted`.
		* @param path - route path beginning with `/`.
		* @param request - method and optional JSON body.
		* @param signal - caller lifetime.
		* @returns the parsed JSON value.
		*/
		async function requestHost$2(path, request, signal) {
			try {
				const init = {
					method: request.method,
					cache: "no-store",
					signal
				};
				if (request.method === "POST") {
					init.headers = { "Content-Type": "application/json" };
					if (request.body !== void 0) init.body = JSON.stringify(request.body);
				}
				const response = await fetch(routeUrl$2(path), init);
				const text = await response.text();
				if (text === "") throw new Error(`Host 没有返回指令数据（HTTP ${response.status}）`);
				try {
					return JSON.parse(text);
				} catch {
					throw new Error(`Host 返回了无法解析的响应（HTTP ${response.status}）`);
				}
			} catch (error) {
				if (aborted$1(signal, error)) throw error;
				throw error instanceof Error ? error : new Error(String(error));
			}
		}
		/**
		* Build the tab runtime over the running page.
		*
		* `ctx` is unused on purpose: the Host exposes one same-origin HTTP route and
		* the browser needs no service lookup, exactly like `createSkillCatalogRuntime`.
		* @param _ctx - browser root context.
		* @returns the runtime the Conversation tab calls.
		*/
		function createAgentInstructionsRuntime(_ctx) {
			return {
				async loadState(sessionId, signal) {
					const query = new URLSearchParams({ sessionId });
					return stateFromEnvelope$3(envelopeOf$1(await requestHost$2(`${AGENT_INSTRUCTIONS_ROUTE}/state?${query.toString()}`, { method: "GET" }, signal)));
				},
				async loadFile(sessionId, id, signal) {
					const query = new URLSearchParams({
						sessionId,
						id
					});
					return fileFromEnvelope(envelopeOf$1(await requestHost$2(`${AGENT_INSTRUCTIONS_ROUTE}/file?${query.toString()}`, { method: "GET" }, signal)));
				},
				async saveFile(request, signal) {
					return writeFromEnvelope(envelopeOf$1(await requestHost$2(`${AGENT_INSTRUCTIONS_ROUTE}/save`, {
						method: "POST",
						body: request
					}, signal)));
				},
				async deleteFile(request, signal) {
					checkDeleteEnvelope(envelopeOf$1(await requestHost$2(`${AGENT_INSTRUCTIONS_ROUTE}/delete`, {
						method: "POST",
						body: request
					}, signal)));
				}
			};
		}
		/**
		* Format one ISO timestamp as a local wall-clock time.
		* @param iso - ISO timestamp, or `null`.
		* @returns `HH:mm:ss` in the local zone, or `null` when unknown or invalid.
		*/
		function formatClock$2(iso) {
			if (iso === null) return null;
			const date = new Date(iso);
			if (Number.isNaN(date.getTime())) return null;
			return date.toLocaleTimeString("zh-CN", { hour12: false });
		}
		/**
		* Format one ISO timestamp as a local date and time.
		*
		* A modification time is shown on its own only when the day is known to be
		* today, which the wire does not say; the full local moment avoids the guess.
		* @param iso - ISO timestamp, or `null`.
		* @returns the local moment, or `null` when unknown or invalid.
		*/
		function formatMoment(iso) {
			if (iso === null) return null;
			const date = new Date(iso);
			if (Number.isNaN(date.getTime())) return null;
			return date.toLocaleString("zh-CN", { hour12: false });
		}
		/**
		* One small status chip.
		* @param key - React key, stable within its row.
		* @param text - chip text.
		* @param tone - optional emphasis.
		* @returns the chip element.
		*/
		function chip(key, text, tone) {
			return react.createElement("span", {
				key,
				className: tone === void 0 ? "ai-chip" : `ai-chip ai-chip--${tone}`
			}, text);
		}
		/**
		* The project-chain directory a candidate belongs to, for the editor header.
		* @param file - candidate being edited.
		* @returns `项目根` or the root-relative directory, and `null` for user roots.
		*/
		function levelLabelOf(file) {
			if (file.scope !== "project") return null;
			const relative = file.levelId.startsWith("project:") ? file.levelId.slice(8) : file.levelId;
			return relative === "" || relative === "." ? COPY$5.projectRoot : relative;
		}
		/**
		* Every chip one file row shows: overlay, injection order, absence, duplicate
		* suppression, and why an existing file was skipped.
		* @param file - the candidate to describe.
		* @returns the chip elements in reading order.
		*/
		function fileChips(file) {
			const chips = [];
			if (file.variant === "local") chips.push(chip("local", COPY$5.local, "warn"));
			if (file.order !== void 0) chips.push(chip("order", `生效 #${file.order}`));
			if (!file.exists) chips.push(chip("missing", COPY$5.missing, "muted"));
			if (file.duplicateOf !== void 0) chips.push(chip("duplicate", `内容与 ${file.duplicateOf} 相同，不会重复注入`, "muted"));
			if (file.skipped === "too-large") chips.push(chip("skipped", COPY$5.tooLarge, "warn"));
			if (file.skipped === "unreadable") chips.push(chip("skipped", COPY$5.unreadable, "warn"));
			return chips;
		}
		/**
		* One candidate row: the row body previews, the trailing action edits.
		*
		* The master-detail split follows the classic list/detail pattern: the body is
		* a real button so a click and Enter/Space both select the file for preview,
		* while the action stays a separate button so editing never accidentally
		* replaces the preview. The selected row carries `data-active`, which is also
		* the style hook for the highlight. Missing files stay visible so a new file
		* has an obvious place to be created.
		* @param props - the candidate, selection, and the preview/open callbacks.
		* @returns the row element.
		*/
		function InstructionFileRow(props) {
			const { file, loadingFileId, activeFileId, onPreview, onOpenFile } = props;
			const busy = loadingFileId === file.id;
			const active = activeFileId === file.id;
			const meta = file.exists ? `${formatInstructionBytes(file.size)} · ${formatMoment(file.modifiedAt) ?? "—"}` : COPY$5.notCreatedMeta;
			return react.createElement("div", {
				className: file.exists ? "ai-file" : "ai-file ai-file--missing",
				"data-active": active ? "true" : "false"
			}, react.createElement("button", {
				type: "button",
				className: "ai-fileMain",
				"aria-pressed": active,
				title: `${file.displayPath} · ${COPY$5.previewTitle}`,
				onClick: () => {
					onPreview(file);
				}
			}, react.createElement("span", { className: "ai-fileHead" }, react.createElement("span", { className: "ai-fileName" }, file.name), ...fileChips(file)), react.createElement("span", { className: "ai-fileMeta" }, meta), react.createElement("span", {
				className: "ai-filePath",
				title: file.absolutePath
			}, file.displayPath)), react.createElement("button", {
				type: "button",
				className: "ai-fileAction",
				onClick: () => {
					onOpenFile(file, file.exists);
				},
				disabled: loadingFileId !== null
			}, busy ? COPY$5.reading : file.exists ? COPY$5.edit : COPY$5.create));
		}
		/**
		* One project directory card: its hierarchy position, absolute path, and all
		* four candidate rows.
		* @param props - the level, its position, and the preview/open callbacks.
		* @returns the card element.
		*/
		function InstructionLevelCard(props) {
			const { level, index, hasMarker, loadingFileId, activeFileId, onPreview, onOpenFile } = props;
			const title = hasMarker ? level.title : COPY$5.noMarkerTitle;
			return react.createElement("div", { className: "ai-level" }, react.createElement("div", { className: "ai-levelHead" }, react.createElement("span", { className: "ai-levelTitle" }, title), react.createElement("span", { className: "ai-levelDepth" }, `第 ${index + 1} 层`), react.createElement("span", {
				className: "ai-levelPath",
				title: level.absolutePath
			}, level.absolutePath)), react.createElement("div", { className: "ai-levelFiles" }, ...level.files.map((file) => react.createElement(InstructionFileRow, {
				key: file.id,
				file,
				loadingFileId,
				activeFileId,
				onPreview,
				onOpenFile
			}))));
		}
		/**
		* One user-global root: its symbolic location plus the candidate row.
		* @param props - the root and the preview/open callbacks.
		* @returns the block element.
		*/
		function UserRootBlock(props) {
			const { root, loadingFileId, activeFileId, onPreview, onOpenFile } = props;
			return react.createElement("div", { className: "ai-rootBlock" }, react.createElement("div", { className: "ai-rootHead" }, react.createElement("span", { className: "ai-rootTitle" }, root.title), react.createElement("span", {
				className: "ai-rootPath",
				title: root.home
			}, root.home)), react.createElement(InstructionFileRow, {
				file: root.file,
				loadingFileId,
				activeFileId,
				onPreview,
				onOpenFile
			}));
		}
		/**
		* One section header: title, optional count, hint, and an optional trailing
		* summary.
		* @param title - section title.
		* @param hint - one-line explanation under the title.
		* @param count - existing-file count, or `null` to omit.
		* @param extra - trailing node, such as the effective-count line.
		* @returns the header element.
		*/
		function sectionHead(title, hint, count, extra) {
			return react.createElement("div", { className: "ai-sectionHead" }, react.createElement("h2", { className: "ai-sectionTitle" }, title), count === null ? null : react.createElement("span", { className: "ai-count" }, String(count)), react.createElement("span", { className: "ai-sectionHint" }, hint), extra === void 0 ? null : extra);
		}
		/**
		* The right-hand preview column: a read-only rendering of the clicked file.
		*
		* This is the detail half of the master-detail split. It never edits: the only
		* action hands the file to the existing editor page, so the preview stays a
		* cheap "what does the model actually read here" answer, and the four classic
		* empty states (no selection, absent file, loading, failed read) all say what
		* to do next instead of rendering a blank pane.
		* @param props - selected candidate, its loaded body, and the open action.
		* @returns the preview pane element.
		*/
		function InstructionPreview(props) {
			const { file, detail, loading, failure, loadingFileId, onOpenFile } = props;
			if (file === null) return react.createElement("div", { className: "ai-previewEmpty" }, react.createElement("div", { className: "ai-previewEmptyTitle" }, COPY$5.previewEmpty), react.createElement("div", { className: "ai-previewEmptyHint" }, COPY$5.previewEmptyHint));
			const busy = loadingFileId === file.id;
			const body = loading ? react.createElement("div", {
				className: "ai-previewLoading",
				role: "status"
			}, COPY$5.previewLoading) : failure !== null ? react.createElement("div", {
				className: "ai-status ai-status--error",
				role: "alert"
			}, react.createElement("div", { className: "ai-statusTitle" }, COPY$5.previewFailurePrefix), react.createElement("div", { className: "ai-statusPath" }, failure)) : !file.exists ? react.createElement("div", { className: "ai-previewMissing" }, COPY$5.previewMissing) : detail === null ? null : react.createElement("pre", { className: "ai-previewBody" }, detail.content === "" ? COPY$5.previewEmptyFile : detail.content);
			return react.createElement("div", { className: "ai-previewCard" }, react.createElement("div", { className: "ai-previewHead" }, react.createElement("span", { className: "ai-previewName" }, file.name), ...fileChips(file), react.createElement("button", {
				type: "button",
				className: "ai-fileAction ai-previewAction",
				onClick: () => {
					onOpenFile(file, file.exists);
				},
				disabled: loadingFileId !== null
			}, busy ? COPY$5.reading : file.exists ? COPY$5.edit : COPY$5.create)), react.createElement("div", {
				className: "ai-previewPath",
				title: file.absolutePath
			}, file.displayPath), react.createElement("div", { className: "ai-previewContent" }, body));
		}
		/**
		* The list page: header, refresh toolbar, chain context, the user-global
		* section, and the project chain from the project root down to the cwd.
		* @param props - assembled state and refresh/open state.
		* @returns the page element.
		*/
		function AgentInstructionsPage(props) {
			const { state, onRefresh, refreshing, updatedAt, staleFailure, openFailure, onPreview, onOpenFile, loadingFileId, preview, previewDetail, previewLoading, previewFailure } = props;
			const updated = formatClock$2(updatedAt);
			const chainTitles = state.levels.map((level) => state.project.hasMarker ? level.title : COPY$5.noMarkerTitle);
			const hasAnyFile = allInstructionFiles(state).some((file) => file.exists);
			const existingUserFiles = state.userRoots.filter((root) => root.file.exists).length;
			const activeFileId = preview?.id ?? null;
			const measured = useElementWidth(props.width);
			return react.createElement("div", {
				className: "ai-page",
				ref: measured.ref,
				"data-compact": measured.width < 720 ? "true" : "false"
			}, react.createElement("style", null, AGENT_INSTRUCTIONS_CSS), react.createElement("div", { className: "ai-inner" }, react.createElement("div", { className: "ai-headRow" }, react.createElement("header", { className: "ai-head" }, react.createElement("h1", { className: "ai-title" }, COPY$5.title), react.createElement("p", { className: "ai-desc" }, COPY$5.description)), react.createElement("div", { className: "ai-toolbar" }, react.createElement("button", {
				type: "button",
				className: "ai-btn",
				onClick: onRefresh,
				disabled: refreshing
			}, refreshing ? COPY$5.refreshing : COPY$5.refresh), updated === null ? null : react.createElement("span", { className: "ai-updated" }, COPY$5.updatedPrefix + updated))), react.createElement("div", { className: "ai-contextBar" }, react.createElement("span", { className: "ai-contextItem" }, COPY$5.contextCwd, react.createElement("span", { className: "ai-contextPath" }, state.cwdDisplay)), react.createElement("span", { className: "ai-contextItem" }, COPY$5.contextProject, react.createElement("span", { className: "ai-contextPath" }, state.project.display))), state.project.hasMarker ? null : react.createElement("div", { className: "ai-hint ai-hint--warn" }, COPY$5.noMarker), staleFailure === null ? null : react.createElement("div", {
				className: "ai-status ai-status--warn",
				role: "status"
			}, react.createElement("div", { className: "ai-statusTitle" }, COPY$5.staleFailure), react.createElement("div", { className: "ai-statusPath" }, staleFailure)), openFailure === null ? null : react.createElement("div", {
				className: "ai-status ai-status--error",
				role: "alert"
			}, react.createElement("div", { className: "ai-statusTitle" }, COPY$5.openFailure), react.createElement("div", { className: "ai-statusPath" }, openFailure)), react.createElement("div", { className: "ai-split" }, react.createElement("div", { className: "ai-main" }, hasAnyFile ? null : react.createElement("div", { className: "ai-empty" }, COPY$5.empty), react.createElement("section", { className: "ai-section" }, sectionHead(COPY$5.userSection, COPY$5.userHint, existingUserFiles), react.createElement("div", { className: "ai-userRoots" }, ...state.userRoots.map((root) => react.createElement(UserRootBlock, {
				key: root.id,
				root,
				loadingFileId,
				activeFileId,
				onPreview,
				onOpenFile
			})))), react.createElement("section", { className: "ai-section" }, sectionHead(COPY$5.projectSection, COPY$5.projectHint, null, react.createElement("span", { className: "ai-summary" }, `${COPY$5.effectivePrefix}${state.effectiveCount}${COPY$5.effectiveSuffix}`)), state.levels.length === 0 ? null : react.createElement("div", { className: "ai-chain" }, react.createElement("span", { className: "ai-chainLabel" }, COPY$5.chainPrefix), react.createElement("span", { className: "ai-chainItems" }, chainTitles.join(COPY$5.chainSeparator))), react.createElement("div", { className: "ai-levels" }, ...state.levels.map((level, index) => react.createElement(InstructionLevelCard, {
				key: level.id,
				level,
				index,
				hasMarker: state.project.hasMarker,
				loadingFileId,
				activeFileId,
				onPreview,
				onOpenFile
			}))))), react.createElement("aside", {
				className: "ai-preview",
				"aria-label": COPY$5.previewLabel
			}, react.createElement("div", { className: "ai-previewTitle" }, COPY$5.previewTitle), react.createElement(InstructionPreview, {
				file: preview,
				detail: previewDetail,
				loading: previewLoading,
				failure: previewFailure,
				loadingFileId,
				onOpenFile
			})))));
		}
		/** The 1 MiB cap as it appears in the byte counter. */
		const BYTE_CAP_TEXT = `${INSTRUCTION_FILE_MAX_BYTES / 1048576} MiB`;
		/**
		* The editor page: hierarchy context, a controlled Markdown textarea, conflict
		* and failure banners, the byte counter, and the save/revert/delete actions.
		*
		* It is pure: every interactive prop is a callback and nothing reads `window`,
		* so the container owns confirmation dialogs and Host calls.
		* @param props - candidate, draft, and editing state.
		* @returns the page element.
		*/
		function InstructionEditorPage(props) {
			const { file, content, onChange, saving, savedAt, failure, conflict, onReload, onBack, onSave, onDelete, onRevert, dirty, creating } = props;
			const bytes = new TextEncoder().encode(content).byteLength;
			const overCap = bytes > INSTRUCTION_FILE_MAX_BYTES;
			const clock = formatClock$2(savedAt);
			const levelLabel = levelLabelOf(file);
			const measured = useElementWidth(props.width);
			return react.createElement("div", {
				className: "ai-page ai-page--editor",
				ref: measured.ref,
				"data-compact": measured.width < 720 ? "true" : "false"
			}, react.createElement("style", null, AGENT_INSTRUCTIONS_CSS), react.createElement("div", { className: "ai-inner" }, react.createElement("button", {
				type: "button",
				className: "ai-back",
				onClick: onBack
			}, COPY$5.back), react.createElement("header", { className: "ai-head" }, react.createElement("h1", { className: "ai-title ai-title--mono" }, file.displayPath), react.createElement("div", { className: "ai-chipRow" }, chip("scope", file.scope === "user" ? COPY$5.userSection : COPY$5.projectSection), levelLabel === null ? null : chip("level", `层级 ${levelLabel}`), file.variant === "local" ? chip("variant", COPY$5.local, "warn") : null, creating ? chip("creating", COPY$5.create) : null), react.createElement("div", {
				className: "ai-editorPath",
				title: file.absolutePath
			}, file.absolutePath), creating ? react.createElement("p", { className: "ai-editorNote" }, COPY$5.editorNote) : null), react.createElement("textarea", {
				className: overCap ? "ai-textarea ai-textarea--over" : "ai-textarea",
				value: content,
				spellCheck: false,
				"aria-label": COPY$5.editorLabel,
				placeholder: COPY$5.editorPlaceholder,
				onChange: (event) => {
					onChange(event.currentTarget.value);
				}
			}), conflict ? react.createElement("div", {
				className: "ai-status ai-status--warn",
				role: "alert"
			}, react.createElement("div", { className: "ai-statusTitle" }, COPY$5.conflict), react.createElement("div", { className: "ai-statusActions" }, react.createElement("button", {
				type: "button",
				className: "ai-btn",
				onClick: onReload
			}, COPY$5.reload))) : null, failure === null ? null : react.createElement("div", {
				className: "ai-status ai-status--error",
				role: "alert"
			}, react.createElement("div", { className: "ai-statusTitle" }, failure)), react.createElement("div", { className: "ai-editorFoot" }, react.createElement("span", { className: overCap ? "ai-bytes ai-bytes--over" : "ai-bytes" }, `${bytes} B / ${BYTE_CAP_TEXT}`), clock === null ? null : react.createElement("span", {
				className: "ai-saved",
				role: "status"
			}, COPY$5.savedPrefix + clock), react.createElement("div", { className: "ai-editorActions" }, react.createElement("button", {
				type: "button",
				className: "ai-btn ai-btn--primary",
				onClick: onSave,
				disabled: saving || !dirty && !creating
			}, saving ? COPY$5.saving : COPY$5.save), react.createElement("button", {
				type: "button",
				className: "ai-btn",
				onClick: onRevert,
				disabled: !dirty
			}, COPY$5.revert), creating ? null : react.createElement("button", {
				type: "button",
				className: "ai-btn ai-btn--danger",
				onClick: onDelete,
				disabled: saving
			}, COPY$5.delete)))));
		}
		/** The unselected preview; the only value that renders the placeholder. */
		const EMPTY_PREVIEW = {
			file: null,
			detail: null,
			loading: false,
			failure: null
		};
		/**
		* Build the Conversation tab body: fetch on mount and on Session switch, and
		* render the list or the editor depending on the current selection.
		*
		* Three controllers own the tab's requests: one for the state list, one for
		* file reads/saves/deletes, and one for the read-only preview. Switching
		* Sessions or unmounting aborts all three, and an aborted answer is dropped
		* rather than written over the next read.
		* @param runtime - Host capabilities.
		* @returns the registered View component.
		*/
		function createAgentInstructionsTab(runtime) {
			function AgentInstructionsTab(props) {
				const { sessionId } = props;
				const measured = useElementWidth();
				const [state, setState] = react.useState(null);
				const [failure, setFailure] = react.useState(null);
				const [staleFailure, setStaleFailure] = react.useState(null);
				const [openFailure, setOpenFailure] = react.useState(null);
				const [refreshing, setRefreshing] = react.useState(false);
				const [updatedAt, setUpdatedAt] = react.useState(null);
				const [selected, setSelected] = react.useState(null);
				const [detail, setDetail] = react.useState(null);
				const [draft, setDraft] = react.useState("");
				const [originalSha1, setOriginalSha1] = react.useState(void 0);
				const [saving, setSaving] = react.useState(false);
				const [savedAt, setSavedAt] = react.useState(null);
				const [saveFailure, setSaveFailure] = react.useState(null);
				const [conflict, setConflict] = react.useState(false);
				const [loadingFileId, setLoadingFileId] = react.useState(null);
				const [creating, setCreating] = react.useState(false);
				const [preview, setPreview] = react.useState(EMPTY_PREVIEW);
				const listInFlight = react.useRef(null);
				const fileInFlight = react.useRef(null);
				const previewInFlight = react.useRef(null);
				const hasData = react.useRef(false);
				/** Drop the selection and every editor-scoped state. */
				function clearSelection() {
					setSelected(null);
					setDetail(null);
					setDraft("");
					setOriginalSha1(void 0);
					setSaving(false);
					setSavedAt(null);
					setSaveFailure(null);
					setConflict(false);
					setLoadingFileId(null);
					setCreating(false);
				}
				const readState = react.useCallback(async (quiet) => {
					listInFlight.current?.abort();
					const controller = new AbortController();
					listInFlight.current = controller;
					setRefreshing(!quiet);
					try {
						const next = await runtime.loadState(sessionId, controller.signal);
						if (controller.signal.aborted) return;
						hasData.current = true;
						setState(next);
						setFailure(null);
						setStaleFailure(null);
						setOpenFailure(null);
						setUpdatedAt((/* @__PURE__ */ new Date()).toISOString());
						setPreview((current) => {
							if (current.file === null) return current;
							const fresh = findInstructionFile(next, current.file.id);
							return fresh === void 0 ? EMPTY_PREVIEW : {
								...current,
								file: fresh
							};
						});
					} catch (error) {
						if (controller.signal.aborted || isAbortError$5(error)) return;
						const message = `指令读取失败：${errorText$5(error)}`;
						if (hasData.current) setStaleFailure(message);
						else setFailure(message);
					} finally {
						if (listInFlight.current === controller) {
							listInFlight.current = null;
							if (!quiet) setRefreshing(false);
						}
					}
				}, [runtime, sessionId]);
				react.useEffect(() => {
					hasData.current = false;
					setState(null);
					setFailure(null);
					setStaleFailure(null);
					setOpenFailure(null);
					setUpdatedAt(null);
					setPreview(EMPTY_PREVIEW);
					clearSelection();
					readState(false);
					return () => {
						listInFlight.current?.abort();
						fileInFlight.current?.abort();
						previewInFlight.current?.abort();
					};
				}, [readState]);
				const openFile = react.useCallback((file, exists) => {
					fileInFlight.current?.abort();
					fileInFlight.current = null;
					setSelected(file);
					setDetail(null);
					setDraft("");
					setOriginalSha1(void 0);
					setSavedAt(null);
					setSaveFailure(null);
					setConflict(false);
					setOpenFailure(null);
					setSaving(false);
					if (!exists) {
						setCreating(true);
						setLoadingFileId(null);
						return;
					}
					setCreating(false);
					const controller = new AbortController();
					fileInFlight.current = controller;
					setLoadingFileId(file.id);
					(async () => {
						try {
							const next = await runtime.loadFile(sessionId, file.id, controller.signal);
							if (controller.signal.aborted) return;
							setDetail(next);
							setSelected(next);
							setDraft(next.content);
							setOriginalSha1(next.sha1);
						} catch (error) {
							if (controller.signal.aborted || isAbortError$5(error)) return;
							setSelected(null);
							setOpenFailure(`打开 ${file.displayPath} 失败：${errorText$5(error)}`);
						} finally {
							if (fileInFlight.current === controller) {
								fileInFlight.current = null;
								setLoadingFileId(null);
							}
						}
					})();
				}, [runtime, sessionId]);
				/**
				* Select one candidate for the read-only preview pane.
				*
				* The selection is committed immediately so the pane headers respond on
				* click even while the body is still on its way; a missing candidate needs
				* no read at all. Every answer is matched against the current selection, so
				* a slow read that lost the race cannot paint over a newer one.
				* @param file - the candidate the user clicked.
				*/
				const previewFile = react.useCallback((file) => {
					previewInFlight.current?.abort();
					previewInFlight.current = null;
					setPreview({
						file,
						detail: null,
						loading: file.exists,
						failure: null
					});
					if (!file.exists) return;
					const controller = new AbortController();
					previewInFlight.current = controller;
					(async () => {
						try {
							const next = await runtime.loadFile(sessionId, file.id, controller.signal);
							if (controller.signal.aborted) return;
							setPreview((current) => current.file?.id === next.id ? {
								file: next,
								detail: next,
								loading: false,
								failure: null
							} : current);
						} catch (error) {
							if (controller.signal.aborted || isAbortError$5(error)) return;
							setPreview((current) => current.file?.id === file.id ? {
								...current,
								loading: false,
								failure: errorText$5(error)
							} : current);
						} finally {
							if (previewInFlight.current === controller) previewInFlight.current = null;
						}
					})();
				}, [runtime, sessionId]);
				react.useEffect(() => {
					const file = preview.file;
					const loaded = preview.detail;
					if (file === null || loaded === null || !file.exists) return;
					if (file.size === loaded.size && file.modifiedAt === loaded.modifiedAt) return;
					previewFile(file);
				}, [
					preview.file,
					preview.detail,
					previewFile
				]);
				/**
				* Leave the editor, asking first when the draft would be lost.
				* @returns nothing; the click handler ignores the result.
				*/
				function back() {
					if (selected === null) return;
					if ((creating ? draft !== "" : detail !== null && draft !== detail.content) && typeof window !== "undefined" && !window.confirm("放弃未保存的修改？")) return;
					fileInFlight.current?.abort();
					fileInFlight.current = null;
					clearSelection();
				}
				/** Write the draft and refresh the list without a spinner on success. */
				function save() {
					if (selected === null || saving) return;
					const controller = new AbortController();
					fileInFlight.current?.abort();
					fileInFlight.current = controller;
					setSaving(true);
					setSaveFailure(null);
					(async () => {
						try {
							const request = {
								sessionId,
								id: selected.id,
								content: draft,
								...originalSha1 === void 0 ? {} : { expectedSha1: originalSha1 }
							};
							const next = await runtime.saveFile(request, controller.signal);
							if (controller.signal.aborted) return;
							setDetail(next);
							setSelected(next);
							setDraft(next.content);
							setOriginalSha1(next.sha1);
							setCreating(false);
							setConflict(false);
							setSaveFailure(null);
							setSavedAt((/* @__PURE__ */ new Date()).toISOString());
							setPreview((current) => current.file?.id === next.id ? {
								file: next,
								detail: next,
								loading: false,
								failure: null
							} : current);
							readState(true);
						} catch (error) {
							if (controller.signal.aborted || isAbortError$5(error)) return;
							const message = errorText$5(error);
							if (message.startsWith("conflict:")) setConflict(true);
							else setSaveFailure(message);
						} finally {
							if (fileInFlight.current === controller) {
								fileInFlight.current = null;
								setSaving(false);
							}
						}
					})();
				}
				/** Re-read the open file, or the list when there is no file yet. */
				function reload() {
					if (selected === null) return;
					setConflict(false);
					setSaveFailure(null);
					if (creating) {
						readState(true);
						return;
					}
					const controller = new AbortController();
					fileInFlight.current?.abort();
					fileInFlight.current = controller;
					setLoadingFileId(selected.id);
					(async () => {
						try {
							const next = await runtime.loadFile(sessionId, selected.id, controller.signal);
							if (controller.signal.aborted) return;
							setDetail(next);
							setSelected(next);
							setDraft(next.content);
							setOriginalSha1(next.sha1);
							setCreating(false);
						} catch (error) {
							if (controller.signal.aborted || isAbortError$5(error)) return;
							setSaveFailure(errorText$5(error));
						} finally {
							if (fileInFlight.current === controller) {
								fileInFlight.current = null;
								setLoadingFileId(null);
							}
						}
					})();
				}
				/** Restore the last loaded content. */
				function revert() {
					setDraft(creating || detail === null ? "" : detail.content);
				}
				/** Delete the open file after a confirmation, then return to the list. */
				function remove() {
					if (selected === null || saving) return;
					if (typeof window !== "undefined" && !window.confirm(`确定删除 ${selected.displayPath} 吗？`)) return;
					const controller = new AbortController();
					fileInFlight.current?.abort();
					fileInFlight.current = controller;
					setSaving(true);
					setSaveFailure(null);
					(async () => {
						try {
							await runtime.deleteFile({
								sessionId,
								id: selected.id
							}, controller.signal);
							if (controller.signal.aborted) return;
							setPreview((current) => current.file?.id === selected.id ? EMPTY_PREVIEW : current);
							clearSelection();
							readState(true);
						} catch (error) {
							if (controller.signal.aborted || isAbortError$5(error)) return;
							setSaveFailure(errorText$5(error));
						} finally {
							if (fileInFlight.current === controller) {
								fileInFlight.current = null;
								setSaving(false);
							}
						}
					})();
				}
				if (state === null) return react.createElement("div", {
					className: "ai-page",
					ref: measured.ref,
					"data-compact": measured.width < 720 ? "true" : "false"
				}, react.createElement("style", null, AGENT_INSTRUCTIONS_CSS), react.createElement("div", { className: "ai-inner" }, react.createElement("header", { className: "ai-head" }, react.createElement("h1", { className: "ai-title" }, COPY$5.title), react.createElement("p", { className: "ai-desc" }, COPY$5.description)), failure === null ? react.createElement("div", {
					className: "ai-loading",
					role: "status"
				}, COPY$5.loading) : react.createElement("div", {
					className: "ai-status ai-status--error",
					role: "alert"
				}, react.createElement("div", { className: "ai-statusTitle" }, failure), react.createElement("div", { className: "ai-statusActions" }, react.createElement("button", {
					type: "button",
					className: "ai-btn",
					onClick: () => {
						readState(false);
					}
				}, COPY$5.retry)))));
				if (selected !== null && (detail !== null || creating)) {
					const dirty = creating ? draft !== "" : detail !== null && draft !== detail.content;
					return react.createElement(InstructionEditorPage, {
						file: detail ?? selected,
						content: draft,
						onChange: setDraft,
						saving,
						savedAt,
						failure: saveFailure,
						conflict,
						onReload: reload,
						onBack: back,
						onSave: save,
						onDelete: remove,
						onRevert: revert,
						dirty,
						creating
					});
				}
				return react.createElement(AgentInstructionsPage, {
					state,
					onRefresh: () => {
						readState(false);
					},
					refreshing,
					updatedAt,
					staleFailure,
					openFailure,
					onPreview: previewFile,
					onOpenFile: (file, exists) => {
						openFile(file, exists);
					},
					loadingFileId,
					preview: preview.file,
					previewDetail: preview.detail,
					previewLoading: preview.loading,
					previewFailure: preview.failure
				});
			}
			return AgentInstructionsTab;
		}
		/**
		* Component-local stylesheet; every color is a Harness theme token.
		*
		* The visual hierarchy follows the Gestalt "common region" rule: each entity is
		* ONE enclosure — a card with a header strip — instead of a card nested inside
		* a bordered list. The light theme makes `bg-layer-1` and `bg-layer-2` both
		* white, so tint alone cannot separate surfaces there; the structure therefore
		* rides on border weight: `--border-l2` at 1px outlines a card, the same token
		* at 0.5px divides its header and rows, and `--border-l1` is left for purely
		* decorative hints. The brand color marks only the selected row.
		*/
		const AGENT_INSTRUCTIONS_CSS = `
.ai-page { box-sizing: border-box; padding: 24px 28px 32px; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.55; font-family: inherit; }
.ai-page * { box-sizing: border-box; }
.ai-inner { display: flex; flex-direction: column; gap: 16px; max-width: 1180px; }
.ai-page--editor .ai-inner { max-width: 780px; }

/* Page chrome: title + actions on one line; context as its own bounded strip. */
.ai-headRow { display: flex; align-items: flex-start; justify-content: space-between; flex-wrap: wrap; gap: 12px; }
.ai-head { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.ai-title { margin: 0; font-size: 16px; font-weight: 600; line-height: 1.4; }
.ai-title--mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 14px; overflow-wrap: anywhere; }
.ai-desc { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.ai-toolbar { display: flex; align-items: center; gap: 8px; padding-top: 3px; }
.ai-btn { flex: none; height: 32px; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; cursor: pointer; white-space: nowrap; }
.ai-btn:hover:not(:disabled) { border-color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); }
.ai-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.ai-btn:disabled { cursor: default; opacity: 0.5; }
.ai-btn--primary { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
.ai-btn--danger { color: var(--dsw-alias-state-error-primary); }
.ai-updated { flex: none; color: var(--dsw-alias-label-secondary); font-size: 11px; white-space: nowrap; }
.ai-contextBar { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 14px; padding: 8px 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 12px; }
.ai-contextItem { display: inline-flex; align-items: baseline; gap: 6px; min-width: 0; }
.ai-contextItem + .ai-contextItem::before { content: ''; flex: none; align-self: center; width: 1px; height: 12px; margin-right: 12px; background: var(--dsw-alias-border-l1); }
.ai-contextPath { color: var(--dsw-alias-label-primary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; overflow-wrap: anywhere; }
.ai-hint { color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
.ai-hint--warn { color: var(--dsw-alias-state-warn-primary); font-size: 12px; }

/* Sections: a rule under each heading draws the boundary the gap alone misses. */
.ai-section { display: flex; flex-direction: column; gap: 10px; }
.ai-sectionHead { display: flex; align-items: baseline; flex-wrap: wrap; gap: 8px; padding-bottom: 8px; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.ai-sectionTitle { margin: 0; font-size: 13px; font-weight: 600; }
.ai-count { flex: none; min-width: 20px; padding: 0 6px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 11px; text-align: center; }
.ai-sectionHint { color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
.ai-summary { margin-left: auto; color: var(--dsw-alias-label-secondary); font-size: 11.5px; white-space: nowrap; }
.ai-chain { display: flex; flex-wrap: wrap; gap: 4px; color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
.ai-chainLabel { flex: none; }
.ai-chainItems { color: var(--dsw-alias-label-primary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; overflow-wrap: anywhere; }

/* User-global roots: two peer cards instead of one list split by hairlines. */
.ai-userRoots { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.ai-rootBlock { display: flex; flex-direction: column; min-width: 0; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); overflow: hidden; }
.ai-rootHead { display: flex; align-items: baseline; flex-wrap: wrap; gap: 6px; padding: 9px 12px; background: var(--dsw-alias-bg-layer-2); border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.ai-rootTitle { font-size: 12.5px; font-weight: 600; }
.ai-rootPath { color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 10.5px; overflow-wrap: anywhere; }

/* Project chain: one card per level, header strip keyed to the level identity. */
.ai-levels { display: flex; flex-direction: column; gap: 10px; }
.ai-level { display: flex; flex-direction: column; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); overflow: hidden; }
.ai-levelHead { display: flex; align-items: baseline; flex-wrap: wrap; gap: 6px 8px; padding: 9px 12px; background: var(--dsw-alias-bg-layer-2); border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.ai-levelTitle { font-size: 13px; font-weight: 600; line-height: 1.35; }
.ai-levelDepth { flex: none; color: var(--dsw-alias-label-secondary); font-size: 10.5px; }
.ai-levelPath { flex-basis: 100%; color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; overflow-wrap: anywhere; }
.ai-levelFiles { display: flex; flex-direction: column; }

/* One row: the whole body is the preview target, the trailing button edits. */
.ai-file { display: flex; align-items: center; gap: 10px; padding: 10px 12px; transition: background 120ms ease; }
.ai-file + .ai-file { border-top: 0.5px solid var(--dsw-alias-border-l2); }
.ai-file:hover { background: var(--dsw-alias-bg-layer-2); box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l2); }
.ai-file[data-active="true"] { background: var(--dsw-alias-bg-layer-2); box-shadow: inset 3px 0 0 var(--dsw-alias-brand-primary), inset 0 0 0 0.5px var(--dsw-alias-border-l2); }
.ai-fileMain { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; padding: 0; margin: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; border-radius: 6px; }
.ai-fileMain:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.ai-fileHead { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.ai-fileName { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13px; font-weight: 600; line-height: 1.35; }
.ai-file--missing .ai-fileName { color: var(--dsw-alias-label-secondary); font-weight: 500; }
.ai-fileAction { flex: none; height: 26px; padding: 0 10px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 7px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 11.5px; cursor: pointer; }
.ai-fileAction:hover:not(:disabled) { border-color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); }
.ai-fileAction:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.ai-fileAction:disabled { cursor: default; opacity: 0.5; }
.ai-file[data-active="true"] .ai-fileAction { border-color: var(--dsw-alias-border-l2); }
.ai-chip { flex: none; padding: 0 6px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 999px; color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 16px; }
.ai-chip--warn { border-color: var(--dsw-alias-state-warn-primary); color: var(--dsw-alias-state-warn-primary); }
.ai-chip--muted { border-style: dashed; }
.ai-chipRow { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.ai-fileMeta { display: block; color: var(--dsw-alias-label-secondary); font-size: 11px; }
.ai-filePath { display: block; color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; overflow-wrap: anywhere; }

/* Master-detail split: the aside gets its own edge so the two panes never blur. */
.ai-split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(300px, 380px); gap: 20px; align-items: start; }
.ai-main { display: flex; flex-direction: column; gap: 18px; min-width: 0; }
.ai-preview { position: sticky; top: 12px; display: flex; flex-direction: column; gap: 8px; min-width: 0; padding-left: 20px; border-left: 0.5px solid var(--dsw-alias-border-l2); }
.ai-previewTitle { color: var(--dsw-alias-label-secondary); font-size: 11.5px; font-weight: 600; }
.ai-previewCard { display: flex; flex-direction: column; max-height: calc(100vh - 190px); max-height: calc(100dvh - 190px); border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); overflow: hidden; }
.ai-previewHead { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; padding: 9px 12px; background: var(--dsw-alias-bg-layer-2); border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.ai-previewName { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13px; font-weight: 600; line-height: 1.35; overflow-wrap: anywhere; }
.ai-previewAction { margin-left: auto; }
.ai-previewPath { padding: 10px 12px 0; color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 10.5px; overflow-wrap: anywhere; }
.ai-previewContent { display: flex; flex-direction: column; flex: 1; min-height: 0; padding: 10px 12px 12px; overflow: auto; }
.ai-previewBody { flex: 1; min-height: 120px; margin: 0; padding: 10px 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.6; white-space: pre-wrap; word-break: break-word; tab-size: 2; }
.ai-previewLoading { padding: 12px; color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.ai-previewMissing { padding: 12px; border: 0.5px dashed var(--dsw-alias-border-l2); border-radius: 8px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.ai-previewEmpty { display: flex; flex-direction: column; gap: 6px; padding: 16px; border: 0.5px dashed var(--dsw-alias-border-l2); border-radius: 12px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.ai-previewEmptyTitle { color: var(--dsw-alias-label-primary); font-weight: 500; }
.ai-previewEmptyHint { font-size: 11.5px; }

/* Empty / loading / status surfaces. */
.ai-empty { padding: 12px; border: 0.5px dashed var(--dsw-alias-border-l2); border-radius: 10px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.ai-loading { color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.ai-status { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); font-size: 12px; }
.ai-statusTitle { font-weight: 500; }
.ai-status--warn { border-color: var(--dsw-alias-state-warn-primary); }
.ai-status--warn .ai-statusTitle { color: var(--dsw-alias-state-warn-primary); }
.ai-status--error { border-color: var(--dsw-alias-state-error-primary); }
.ai-status--error .ai-statusTitle { color: var(--dsw-alias-state-error-primary); }
.ai-statusPath { color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; overflow-wrap: anywhere; }
.ai-statusActions { display: flex; gap: 8px; padding-top: 2px; }

/* Editor page. */
.ai-back { align-self: flex-start; padding: 0; border: 0; background: none; color: var(--dsw-alias-brand-primary); font: inherit; font-size: 12px; line-height: 1.4; cursor: pointer; }
.ai-back:hover { text-decoration: underline; text-underline-offset: 2px; }
.ai-back:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; border-radius: 4px; }
.ai-editorPath { color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; overflow-wrap: anywhere; }
.ai-editorNote { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
.ai-textarea { width: 100%; min-height: min(340px, 45vh); min-height: min(340px, 45dvh); padding: 10px 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12.5px; line-height: 1.6; resize: vertical; }
.ai-textarea::placeholder { color: var(--dsw-alias-label-secondary); opacity: 0.7; }
.ai-textarea:focus-visible { outline: none; border-color: var(--dsw-alias-brand-primary); }
.ai-textarea--over { border-color: var(--dsw-alias-state-warn-primary); }
.ai-editorFoot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.ai-bytes { color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; white-space: nowrap; }
.ai-bytes--over { color: var(--dsw-alias-state-warn-primary); }
.ai-saved { color: var(--dsw-alias-state-success-primary); font-size: 11.5px; white-space: nowrap; }
.ai-editorActions { display: flex; gap: 8px; margin-left: auto; }

/* Narrow Conversation views stack the detail pane above the list. */
/* 窄面板：预览叠到列表上方，两个并列的用户级卡片改成单列。分档按页面根节点测量出来的宽度，宽窗口里的窄标签页也算窄。 */
.ai-page[data-compact='true'] { padding: 16px 16px calc(20px + env(safe-area-inset-bottom)); }
.ai-page[data-compact='true'] .ai-split { grid-template-columns: minmax(0, 1fr); }
.ai-page[data-compact='true'] .ai-preview {
  position: static;
  order: -1;
  padding: 0 0 14px;
  border-left: 0;
  border-bottom: 0.5px solid var(--dsw-alias-border-l2);
}
.ai-page[data-compact='true'] .ai-previewCard { max-height: none; }
.ai-page[data-compact='true'] .ai-previewContent { max-height: 320px; }
.ai-page[data-compact='true'] .ai-userRoots { grid-template-columns: minmax(0, 1fr); }
.ai-page[data-compact='true'] .ai-title { font-size: 15px; }

/* 触屏：按钮与行高抬到 32px 以上，文本域用 16px 字号（低于它 iOS 聚焦时会放大整页）。 */
@media (hover: none), (pointer: coarse) {
  .ai-btn, .ai-fileAction { min-height: 32px; }
  .ai-fileAction { height: 32px; }
  .ai-file { padding: 12px; }
  .ai-textarea { font-size: 16px; }
  .ai-split { gap: 14px; }
}
`;
		// src/mcp-manager/layout.ts
		/**
		* MCP 页的分档。
		*
		* 宽档是主从两栏：左边服务器列表，右边详情。窄档把详情改成整页，由“返回列表”退回，列表与详情不再同时占着宽度，也不会出现两个滚动区。
		*
		* @module dsh-session-map/mcp-manager/layout
		*/
		/**
		* 按页面宽度选排法。
		* @param width - 页面根节点的宽度，单位像素。
		* @returns `push` 表示列表与详情二选一。
		*/
		function mcpPaneMode(width) {
			return width < 800 ? "push" : "split";
		}
		// src/mcp-manager/model.ts
		/**
		* Shared vocabulary for the Conversation → MCP tab.
		*
		* Manages native `@deepseek-ai/dsh-mcp-client` rows in the current profile's
		* `cordis.patch.yml`, kept inside a marker-delimited block owned by this plugin.
		* The Host half owns filesystem I/O, probes, OAuth, and loader hot-apply; the
		* browser half renders the approved design screens and talks only through the
		* same-origin route family below.
		*
		* This module stays platform-neutral — no Node imports — because the browser
		* bundle imports it too.
		*
		* @module dsh-session-map/mcp-manager/model
		*/
		/** Route family shared by the Host routes and the browser tab. */
		const MCP_MANAGER_ROUTE = "/plugin-mcp-manager";
		/** Package name every managed row must carry. */
		const MCP_CLIENT_PACKAGE = "@deepseek-ai/dsh-mcp-client";
		/** serverName / namespace rule from dsh-mcp-client. */
		const MCP_SERVER_NAME_RE = /^[A-Za-z0-9_-]{1,32}$/;
		/** Default tools/call timeout, matching the product. */
		const MCP_DEFAULT_TIMEOUT_MS = 6e4;
		/**
		* A form / import payload this plugin can explain to a human.
		*
		* The route layer maps this straight onto HTTP 400, so it never has to guess
		* from the Chinese message whether the caller or the server is at fault.
		*/
		var McpInputError = class extends Error {
			code = "bad-request";
			constructor(message) {
				super(message);
				this.name = "McpInputError";
			}
		};
		/**
		* Summarise a tool parameters schema into name/type/required rows.
		* @param parameters - JSON Schema-like object from tools.schemas().
		*/
		function summariseParameters(parameters) {
			if (!isObject(parameters)) return [];
			const properties = isObject(parameters.properties) ? parameters.properties : void 0;
			if (properties === void 0) return [];
			const required = new Set(Array.isArray(parameters.required) ? parameters.required.filter((item) => typeof item === "string") : []);
			const rows = [];
			for (const [name, schema] of Object.entries(properties)) rows.push({
				name,
				type: parameterTypeLabel(schema),
				required: required.has(name)
			});
			return rows;
		}
		/**
		* Compact type label for one JSON Schema node.
		* @param schema - property schema.
		*/
		function parameterTypeLabel(schema) {
			if (!isObject(schema)) return "any";
			if (typeof schema.type === "string") {
				if (schema.type === "array") return `${isObject(schema.items) ? parameterTypeLabel(schema.items) : "any"}[]`;
				return schema.type;
			}
			if (Array.isArray(schema.type)) return schema.type.map((item) => String(item)).join("|");
			if (Array.isArray(schema.enum)) return "enum";
			if (schema.anyOf !== void 0 || schema.oneOf !== void 0) return "union";
			return "object";
		}
		/**
		* One-line parameter summary: `path: string · session?: string`.
		* @param parameters - JSON Schema-like object.
		*/
		function formatParameterSummary(parameters) {
			const rows = summariseParameters(parameters);
			if (rows.length === 0) return "";
			return rows.map((row) => `${row.name}${row.required ? "" : "?"}: ${row.type}`).join(" · ");
		}
		/**
		* Whether an unknown value is a plain object record.
		* @param value - candidate.
		*/
		function isObject(value) {
			return typeof value === "object" && value !== null && !Array.isArray(value);
		}
		/**
		* Read one non-empty trimmed string, or undefined.
		* @param value - candidate.
		*/
		function nonEmptyString(value) {
			if (typeof value !== "string") return void 0;
			const trimmed = value.trim();
			return trimmed === "" ? void 0 : trimmed;
		}
		/**
		* Keep only string→string entries from a map-like value.
		* @param value - candidate.
		*/
		function stringMap(value) {
			if (!isObject(value)) return {};
			const out = {};
			for (const [key, item] of Object.entries(value)) {
				if (typeof item !== "string") continue;
				const name = key.trim();
				if (name === "") continue;
				out[name] = item;
			}
			return out;
		}
		/**
		* Validate and normalize a create/update form payload.
		* @param input - raw form value.
		* @returns a clean input, or throws Error with a Chinese message.
		*/
		function normalizeServerInput(input) {
			if (!isObject(input)) throw new McpInputError("请求体无效");
			const name = nonEmptyString(input.name);
			if (name === void 0 || !MCP_SERVER_NAME_RE.test(name)) throw new McpInputError("名称只能是 1–32 位字母、数字、下划线或连字符");
			const transport = input.transport === "http" ? "http" : "stdio";
			const enabled = input.enabled !== false;
			const timeoutRaw = Number(input.timeoutMs);
			const timeoutMs = Number.isFinite(timeoutRaw) && timeoutRaw > 0 ? Math.round(timeoutRaw) : void 0;
			const reconnectEnabled = input.reconnectEnabled === false ? false : true;
			const id = nonEmptyString(input.id);
			if (transport === "http") {
				const url = nonEmptyString(input.url);
				if (url === void 0 || !/^https?:\/\//i.test(url)) throw new McpInputError("请填写以 http(s):// 开头的地址");
				return {
					...id !== void 0 ? { id } : {},
					name,
					transport,
					enabled,
					url,
					headers: stringMap(input.headers),
					...timeoutMs !== void 0 ? { timeoutMs } : {},
					reconnectEnabled
				};
			}
			const command = nonEmptyString(input.command);
			if (command === void 0) throw new McpInputError("请填写启动命令");
			const args = Array.isArray(input.args) ? input.args.map((item) => String(item)).filter((item) => item.length > 0) : [];
			return {
				...id !== void 0 ? { id } : {},
				name,
				transport,
				enabled,
				command,
				args,
				env: stringMap(input.env),
				cwd: nonEmptyString(input.cwd) ?? "",
				...timeoutMs !== void 0 ? { timeoutMs } : {},
				reconnectEnabled
			};
		}
		/**
		* Unwrap a state envelope.
		* @param body - Host JSON.
		*/
		function stateFromEnvelope$2(body) {
			if (!body.ok) throw new Error(body.error.message);
			return body.state;
		}
		/**
		* Unwrap a Session-visibility envelope.
		* @param body - Host JSON.
		*/
		function sessionStateFromEnvelope(body) {
			if (!body.ok) throw new Error(body.error.message);
			return body.state;
		}
		/**
		* Unwrap one Session's temporary tool-allowance envelope.
		* @param body - Host JSON.
		*/
		function sessionAllowedToolsFromEnvelope(body) {
			if (!body.ok) throw new Error(body.error.message);
			return body.allowedTools;
		}
		/**
		* Unwrap a diagnose envelope.
		* @param body - Host JSON.
		*/
		function diagnoseFromEnvelope(body) {
			if (!body.ok) throw new Error(body.error.message);
			return body.result;
		}
		/**
		* Unwrap an export envelope.
		* @param body - Host JSON.
		*/
		function exportFromEnvelope(body) {
			if (!body.ok) throw new Error(body.error.message);
			return body.result;
		}
		/**
		* Unwrap an OAuth start envelope.
		* @param body - Host JSON.
		*/
		function oauthStartFromEnvelope(body) {
			if (!body.ok) throw new Error(body.error.message);
			return body.result;
		}
		/**
		* Unwrap an OAuth poll envelope.
		* @param body - Host JSON.
		*/
		function oauthPollFromEnvelope(body) {
			if (!body.ok) throw new Error(body.error.message);
			return body.result;
		}
		/**
		* Unwrap an adopt envelope.
		* @param body - Host JSON.
		*/
		function adoptFromEnvelope(body) {
			if (!body.ok) throw new Error(body.error.message);
			return body.result;
		}
		/**
		* Unwrap a bare ok envelope.
		* @param body - Host JSON.
		*/
		function checkOkEnvelope(body) {
			if (!body.ok) throw new Error(body.error.message);
			return body.warning;
		}
		// src/mcp-manager/copy.ts
		/**
		* Chinese copy for the MCP manager tab.
		*
		* One place for wording, so a text change never means editing the renderer.
		*
		* @module dsh-session-map/mcp-manager/copy
		*/
		/** Fixed UI copy; Chinese-first like the other Conversation seats. */
		const COPY$4 = {
			title: "MCP",
			description: "管理当前 profile 的原生 dsh-mcp-client 服务器：增删改、启停、HTTP 鉴权；写入 cordis.patch.yml。",
			import: "导入",
			export: "导出",
			add: "添加服务器",
			searchPlaceholder: "搜索名称、命令或 URL",
			defaultLabel: "新会话默认启用 MCP",
			defaultOn: "新会话会带上全部已启用的 MCP 工具",
			defaultOff: "关闭时，新会话默认不加载 MCP 工具，可在会话的 MCP 面板按需打开",
			filterAll: "全部",
			filterOnline: "已连接",
			filterAuth: "需鉴权",
			filterOff: "已禁用",
			refresh: "刷新",
			refreshing: "读取中…",
			loading: "正在读取 MCP 服务器…",
			retry: "重试",
			updatedPrefix: "更新于 ",
			staleFailure: "本次刷新失败，下面仍是上一次读到的结果。",
			emptyTitle: "还没有 MCP 服务器",
			emptyBody: "添加一条 stdio 或 streamable-http 配置，或粘贴 Claude / Codex 的 mcpServers JSON。保存后会出现在对话标签栏「MCP」页。",
			emptyCtaAdd: "添加第一台服务器",
			emptyCtaImport: "从 JSON 导入",
			importJson: "导入 JSON",
			edit: "编辑",
			diagnose: "诊断",
			delete: "删除",
			reconnect: "重连",
			reconnecting: "连接中…",
			login: "登录",
			loggingIn: "登录中…",
			loginOpen: "打开登录页",
			loginOpenHint: "如果浏览器拦截了新窗口，点上面的链接继续登录。",
			refreshToken: "刷新令牌",
			refreshingToken: "刷新令牌中…",
			authTitle: "需要登录",
			authBody: "服务器返回 401。将走 OAuth 2.1（authorization code + PKCE），Token 写回 Authorization 头。",
			toolsTitle: "工具",
			toolsHintPrefix: "模型侧名称形如 mcp__",
			toolsHintSuffix: "__*",
			toolsUnavailableTitle: "工具列表不可用",
			toolsUnavailableBody: "完成登录并刷新后，这里会列出工具。",
			toolsDownBody: "服务暂时连不上。点「重连」再试一次，或打开「诊断」看完整日志。",
			toolsCountOnlyTitlePrefix: "已注册 ",
			toolsCountOnlyTitleSuffix: " 个工具",
			toolsCountOnlyBody: "名称与描述还没加载到详情。请完全重启 DeepSeek Harness（不只是刷新网页）后再点「刷新」。",
			toolsSearchPlaceholder: "搜索工具名称或描述",
			toolsNoMatch: "没有匹配的工具",
			toolsParamsEmpty: "无参数",
			toolsParamsExpand: "展开 schema",
			toolsParamsCollapse: "收起 schema",
			toolsMatchPrefix: "显示 ",
			toolsMatchMid: " / ",
			toolsMatchSuffix: " 个",
			permTitle: "工具权限",
			permAllow: "放行",
			permAsk: "问我",
			permDeny: "禁止",
			permBulkAllow: "全部放行",
			permBulkAsk: "全部问我",
			permBulkDeny: "全部禁止",
			permDefaultDeny: "新工具默认禁止",
			permDefaultBody: "以后新增的工具自动藏起来，不会自己变成可用。",
			permDefaultPrefix: "默认 · ",
			permDefaultTitlePrefix: "新工具默认",
			permDefaultDenyBody: "以后新增的工具自动藏起来，不会自己变成可用。",
			permDefaultAllowBody: "以后新增的工具直接可用。要收紧就点「全部禁止」。",
			permDefaultAskBody: "以后新增的工具，每次调用都要你确认一次。",
			permUnnamedPrefix: "未点名 ",
			permCountsMid: " · ",
			permAllowPrefix: "放行 ",
			permAskPrefix: "问我 ",
			permDenyPrefix: "禁止 ",
			fieldTransport: "传输",
			fieldCommand: "命令",
			fieldArgs: "参数",
			fieldEnv: "环境变量",
			fieldCwd: "工作目录",
			fieldUrl: "URL",
			fieldHeaders: "请求头",
			fieldTimeout: "调用超时",
			fieldReconnect: "自动重连",
			reconnectOn: "开",
			reconnectOff: "关",
			namespacePrefix: "mcp__",
			configIdPrefix: "配置 id：",
			nsPrefix: "工具命名空间 ",
			formAddTitle: "添加服务器",
			formEditTitle: "编辑服务器",
			formDesc: "写入当前 profile 的 cordis.patch.yml；serverName 在同一作用域内唯一。",
			cancel: "取消",
			save: "保存",
			saving: "保存中…",
			labelName: "serverName",
			hintName: "仅 [A-Za-z0-9_-]，最长 32；工具名会变成 mcp__<name>__*",
			labelTransport: "传输",
			transportStdio: "stdio",
			transportHttp: "streamable-http",
			labelCommand: "命令",
			labelArgs: "参数（每行一个）",
			labelEnv: "环境变量（KEY=VALUE，每行一个）",
			hintEnv: "支持字面量或 $VAR；保存后密钥默认遮罩显示",
			secretHint: "保存时只改你写下的行：整行删掉视为不修改，保留键名、把值留空才是删除；加载时求值的 !!js 表达式不会被本页改动。",
			expressionPrefix: "另有 ",
			expressionSuffix: " 个加载时求值（!!js）的配置项，本页不展示，也不会改动。",
			warningTitle: "已写入配置，但热应用失败：",
			gateWarnTitle: "权限门未完全生效：",
			labelCwd: "工作目录（可选）",
			labelUrl: "URL",
			labelHeaders: "请求头（KEY=VALUE，每行一个）",
			advanced: "高级",
			labelTimeout: "调用超时 ms",
			labelReconnect: "自动重连",
			enabled: "启用",
			previewTitle: "将写入的片段",
			formNoteTitle: "注意",
			formNoteBody: "保存后热应用到 loader。HTTP 若返回 401，详情页会出现「登录」；Token 明文写入 patch，请勿分享该文件。",
			diagnoseTitle: "诊断",
			diagnoseDesc: "一次性探测：stdio 抓取约 6 秒 stdout/stderr；HTTP 跑 initialize + tools/list。",
			diagnoseBack: "← ",
			copyLog: "复制日志",
			rerun: "重新诊断",
			diagnosing: "诊断中…",
			diagnoseTarget: "目标",
			diagnoseNoteTitle: "说明",
			diagnoseNoteBody: "诊断是一次性探针，不会留下常驻连接。HTTP 若 401，transcript 会附带 OAuth 元数据；密钥在日志里始终遮罩。",
			importTitle: "导入 JSON",
			importDesc: "粘贴 Claude / Codex 的 mcpServers JSON，或服务器数组 / 名称映射。",
			importPlaceholder: "{\n  \"mcpServers\": {\n    \"github\": { \"command\": \"npx\", \"args\": [\"-y\", \"@modelcontextprotocol/server-github\"] }\n  }\n}",
			importRun: "导入",
			importing: "导入中…",
			exportTitle: "导出",
			exportCopied: "已复制到剪贴板",
			exportDownload: "下载 JSON",
			exportCopy: "复制",
			stateOnline: "已连接",
			stateAuth: "需鉴权",
			stateIdle: "启动中",
			stateDown: "不可用",
			stateOff: "已禁用",
			confirmDelete: "确定删除服务器「",
			confirmDeleteSuffix: "」吗？会从 cordis.patch.yml 移除。",
			confirmDiscard: "放弃未保存的修改？",
			noSelection: "点击左侧服务器查看详情。",
			noMatch: "没有匹配的服务器。",
			unauthorizedHint: "未设置 · 登录后写入 Bearer Token",
			unmanagedTitlePrefix: "检测到 ",
			unmanagedTitleSuffix: " 台未纳管的服务器",
			unmanagedBody: "它们是 cordis.patch.yml 里管理块之外的手写行，本页看不到、也管不了。",
			adoptRun: "收编",
			adopting: "收编中…",
			adoptConfirmCrumb: "收编未纳管服务器",
			adoptConfirmTitlePrefix: "把 ",
			adoptConfirmTitleSuffix: " 台服务器移入管理",
			adoptBody: "手写的行会从 cordis.patch.yml 的原位置删除，原文移入 dsh-session-map 管理块：配置一字不动（含 Authorization），行 ID 保持不变，loader 加载的还是同一批条目，服务不会断线。",
			adoptWriteLabel: "写入",
			adoptGo: "确认收编",
			adoptDonePrefix: "已收编 ",
			adoptDoneNamesMid: " 台：",
			adoptDoneSuffix: " 现在由本页管理",
			adoptSkippedMid: "；",
			adoptSkippedSuffix: "，已跳过",
			adoptNoneFound: "没有发现可收编的服务器"
		};
		// src/mcp-manager/css.ts
		/**
		* Component-local stylesheet for the MCP manager tab.
		*
		* Every color is a Harness theme token, so light and dark themes both work.
		*
		* @module dsh-session-map/mcp-manager/css
		*/
		/**
		* Component-local stylesheet; every color is a Harness theme token.
		*
		* Visual rules match session-map / agent-instructions: 0.5px hairlines for
		* internal dividers, 1px card outlines, brand color only for selection.
		*/
		const MCP_MANAGER_CSS = `
.mcp-page { box-sizing: border-box; height: 100%; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.55; font-family: inherit; }
.mcp-page * { box-sizing: border-box; }
.mcp-shell { display: flex; flex-direction: column; gap: 12px; height: 100%; min-height: 0; padding: 0 0 16px; }
.mcp-header { display: flex; flex-direction: column; gap: 12px; padding: 18px 24px 14px; border-bottom: 0.5px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); }
.mcp-head { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.mcp-title { margin: 0; font-size: 16px; font-weight: 600; line-height: 1.4; }
.mcp-desc { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.mcp-toolbar, .mcp-toolbarRow, .mcp-detailActions, .mcp-emptyActions, .mcp-statusActions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.mcp-toolbarRow { gap: 10px; }
.mcp-btn { flex: none; height: 32px; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; cursor: pointer; white-space: nowrap; }
.mcp-btn:hover:not(:disabled) { border-color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); }
.mcp-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.mcp-btn:disabled { cursor: default; opacity: 0.5; }
/*
 * Filled primary: brand fill + bg-base text (brand is light on dark themes).
 * Re-assert background/color on hover — the generic .mcp-btn:hover otherwise
 * paints bg-layer-2 and leaves bg-base text, which vanishes on dark themes.
 */
.mcp-btn--primary,
.mcp-btn--primary:hover:not(:disabled),
.mcp-btn--primary:focus-visible {
  border-color: var(--dsw-alias-brand-primary);
  background: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-bg-base);
}
.mcp-btn--primary:hover:not(:disabled) { filter: brightness(1.08); }
.mcp-btn--danger { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, var(--dsw-alias-border-l2)); }
.mcp-btn--auth { border: none; background: #b45309; color: #fff; }
.mcp-btn--auth:hover:not(:disabled) { filter: brightness(1.05); }
.mcp-btn--authLink { display: inline-flex; align-items: center; justify-content: center; text-decoration: none; border-color: #b45309; color: #b45309; }
.mcp-btn--authLink:hover { background: color-mix(in srgb, #b45309 10%, transparent); }
.mcp-updated { color: var(--dsw-alias-label-secondary); font-size: 11px; white-space: nowrap; }
.mcp-search { flex: 1 1 180px; min-width: 140px; height: 34px; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; }
.mcp-search:focus-visible { outline: none; border-color: var(--dsw-alias-brand-primary); }
.mcp-chips { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.mcp-chip { height: 28px; padding: 0 10px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 999px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; cursor: pointer; }
.mcp-chip[data-active="true"] { border-color: transparent; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent); color: var(--dsw-alias-brand-primary); font-weight: 600; }
.mcp-split { display: flex; flex: 1 1 auto; min-height: 0; overflow: hidden; border-top: 0.5px solid var(--dsw-alias-border-l2); }
.mcp-master { display: flex; flex-direction: column; gap: 10px; width: min(420px, 42%); flex-shrink: 0; padding: 14px; overflow: auto; border-right: 0.5px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); }
/*
 * List controls live above the rows they act on: create/import/export, then
 * search + refresh, then the filter chips. Slightly tighter than the shared
 * .mcp-btn size so three actions plus a timestamp fit a 420px column.
 */
.mcp-masterTools { display: flex; flex-direction: column; gap: 9px; padding: 0 0 11px; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.mcp-masterTools .mcp-toolbar { gap: 7px; }
.mcp-masterTools .mcp-toolbarRow { gap: 7px; flex-wrap: nowrap; }
.mcp-masterTools .mcp-btn { height: 30px; padding: 0 10px; }
.mcp-masterTools .mcp-btn--primary { padding: 0 11px; }
.mcp-masterTools .mcp-search { height: 32px; padding: 0 11px; }
.mcp-masterTools .mcp-chips { gap: 6px; }
.mcp-masterTools .mcp-chip { height: 26px; padding: 0 9px; font-size: 11.5px; }
.mcp-masterTools .mcp-updated { margin: 0 0 0 auto; }
.mcp-defaultRow { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 0 0; border-top: 0.5px solid var(--dsw-alias-border-l2); }
.mcp-defaultText { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.mcp-defaultLabel { font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.mcp-defaultHint { font-size: 11px; line-height: 1.4; color: var(--dsw-alias-label-secondary); }
/*
 * The page fills the window from its own top edge (measured in ListPage), so
 * this pane is the one scroll region of the right column: the head, the field
 * cards and the tool list travel together, and the tool list is never a window
 * of its own height. The extra bottom padding keeps the last row off the pane's
 * edge once it is scrolled to the end.
 */
.mcp-detailPane { display: flex; flex-direction: column; flex: 1 1 auto; min-width: 0; min-height: 0; overflow: auto; padding: 18px 22px 26px; background: var(--dsw-alias-bg-layer-1); }
.mcp-row { display: flex; flex-direction: column; gap: 8px; width: 100%; padding: 12px 14px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); color: inherit; font: inherit; text-align: left; cursor: pointer; }
.mcp-row:hover { border-color: var(--dsw-alias-label-secondary); }
.mcp-row[data-active="true"] { border-color: var(--dsw-alias-brand-primary); box-shadow: 0 0 0 1px var(--dsw-alias-brand-primary); }
.mcp-row:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.mcp-row--off { opacity: 0.72; }
.mcp-rowTop { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.mcp-rowId { display: flex; align-items: center; gap: 8px; min-width: 0; }
.mcp-rowName { font-size: 14px; font-weight: 650; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mcp-rowMeta { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.45; overflow-wrap: anywhere; }
.mcp-dot { width: 8px; height: 8px; border-radius: 999px; flex: none; background: var(--dsw-alias-label-secondary); }
.mcp-dot--lg { width: 10px; height: 10px; }
.mcp-dot[data-state="online"] { background: var(--dsw-alias-state-success-primary); }
.mcp-dot[data-state="auth"] { background: var(--dsw-alias-state-warn-primary); }
.mcp-dot[data-state="idle"] { background: var(--dsw-alias-label-secondary); }
.mcp-dot[data-state="down"] { background: var(--dsw-alias-state-error-primary); }
.mcp-dot[data-state="off"] { background: var(--dsw-alias-border-l2); }
.mcp-badge { flex: none; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 650; }
.mcp-badge--stdio { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent); color: var(--dsw-alias-brand-primary); }
.mcp-badge--http { background: color-mix(in srgb, #c2410c 14%, transparent); color: #c2410c; }
.mcp-switch { width: 36px; height: 20px; border: none; border-radius: 999px; padding: 2px; background: var(--dsw-alias-border-l2); cursor: pointer; position: relative; flex: none; }
.mcp-switch::after { content: ''; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 999px; background: #fff; transition: transform 120ms ease; box-shadow: 0 1px 2px rgba(0,0,0,.25); }
.mcp-switch[data-on="true"] { background: var(--dsw-alias-state-success-primary); }
.mcp-switch[data-on="true"]::after { transform: translateX(16px); }
.mcp-switch:disabled { opacity: 0.5; cursor: default; }
/*
 * The detail column is one tall block: nothing inside it shrinks to fit the
 * pane, so the pane scrolls and the tool list keeps its full height. A flex
 * child with a zero min-height ancestor would be squeezed into a window again,
 * which is why this chain carries flex-shrink: 0 at every level.
 */
.mcp-detail { display: flex; flex-direction: column; flex: 0 0 auto; gap: 14px; }
.mcp-detailEmpty, .mcp-noMatch, .mcp-loading { color: var(--dsw-alias-label-secondary); font-size: 12.5px; padding: 20px 4px; }
.mcp-detailHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
.mcp-detailTitle { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.mcp-detailNameRow { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.mcp-detailName { margin: 0; font-size: 18px; font-weight: 700; }
.mcp-detailSub { color: var(--dsw-alias-label-secondary); font-size: 12.5px; overflow-wrap: anywhere; }
.mcp-statusPill { padding: 3px 8px; border-radius: 999px; font-size: 12px; font-weight: 600; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); }
.mcp-statusPill[data-state="online"] { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 16%, transparent); color: var(--dsw-alias-state-success-primary); }
.mcp-statusPill[data-state="auth"] { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 16%, transparent); color: var(--dsw-alias-state-warn-primary); }
.mcp-statusPill[data-state="down"] { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 16%, transparent); color: var(--dsw-alias-state-error-primary); }
.mcp-authBanner { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 12px 14px; border: 0.5px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, var(--dsw-alias-border-l2)); border-radius: 12px; background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent); }
.mcp-authText { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.mcp-authTitle { font-weight: 700; color: var(--dsw-alias-state-warn-primary); }
.mcp-authBody { font-size: 12px; color: var(--dsw-alias-state-warn-primary); }
.mcp-authHint { font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
.mcp-authActions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
.mcp-fields, .mcp-toolList { display: flex; flex-direction: column; flex: 0 0 auto; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; overflow: hidden; background: var(--dsw-alias-bg-layer-1); }
.mcp-field { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; padding: 11px 14px; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.mcp-field--soft { background: var(--dsw-alias-bg-layer-2); }
.mcp-field--last, .mcp-tool:last-child { border-bottom: 0; }
.mcp-fieldLabel { flex: none; font-size: 12px; font-weight: 650; color: var(--dsw-alias-label-secondary); }
.mcp-fieldValue { text-align: right; font-size: 13px; overflow-wrap: anywhere; }
.mcp-tools { display: flex; flex-direction: column; flex-shrink: 0; gap: 8px; }
.mcp-toolsHead { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.mcp-toolsTitle { font-size: 13.5px; font-weight: 700; }
.mcp-toolsHint { color: var(--dsw-alias-label-secondary); font-size: 12px; }
.mcp-toolSearch { width: 100%; height: 34px; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; }
.mcp-toolSearch:focus-visible { outline: none; border-color: var(--dsw-alias-brand-primary); }
.mcp-toolsNoMatch { padding: 18px 14px; border: 0.5px dashed var(--dsw-alias-border-l2); border-radius: 12px; color: var(--dsw-alias-label-secondary); font-size: 12.5px; text-align: center; background: var(--dsw-alias-bg-layer-2); }
.mcp-tool { display: flex; flex-direction: column; gap: 4px; padding: 11px 14px; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.mcp-tool--soft { background: var(--dsw-alias-bg-layer-2); }
.mcp-tool:last-child { border-bottom: none; }
.mcp-toolName { font-size: 13px; font-weight: 600; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
/* The name and its permission control share one line, so a long tool name
 * wraps under the control instead of pushing it away. */
.mcp-toolTop { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.mcp-toolTop .mcp-toolName { min-width: 0; overflow-wrap: anywhere; }
/* Three answers, one control. Deliberately not a switch: "ask" is a different
 * kind of answer (it runs, but only after a human agrees), not a degree of on. */
.mcp-perm { display: flex; align-items: center; gap: 2px; flex: none; padding: 2px; background: var(--dsw-alias-bg-base); border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; }
.mcp-permSeg { padding: 0 9px; height: 24px; border: 0; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11.5px; white-space: nowrap; cursor: pointer; }
.mcp-permSeg:disabled { cursor: default; opacity: 0.5; }
.mcp-permSeg:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.mcp-permSeg[data-active="true"] { font-weight: 600; }
.mcp-permSeg[data-active="true"][data-permission="allow"] { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 16%, transparent); color: var(--dsw-alias-state-success-primary); }
.mcp-permSeg[data-active="true"][data-permission="ask"] { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 18%, transparent); color: var(--dsw-alias-state-warn-primary); }
.mcp-permSeg[data-active="true"][data-permission="deny"] { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 16%, transparent); color: var(--dsw-alias-state-error-primary); }
.mcp-toolsBulk { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.mcp-bulk { padding: 0 10px; height: 26px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); font: inherit; font-size: 11.5px; font-weight: 600; white-space: nowrap; cursor: pointer; }
.mcp-bulk:hover:not(:disabled) { border-color: var(--dsw-alias-label-secondary); }
.mcp-bulk:disabled { opacity: 0.5; cursor: default; }
.mcp-bulk--allow { color: var(--dsw-alias-state-success-primary); }
.mcp-bulk--ask { color: var(--dsw-alias-state-warn-primary); }
.mcp-bulk--deny { color: var(--dsw-alias-state-error-primary); }
.mcp-default { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 11px 14px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-2); }
.mcp-exprNote { padding: 9px 12px; border: 0.5px dashed var(--dsw-alias-border-l2); border-radius: 10px; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.5; }
.mcp-defaultText { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.mcp-defaultTitle { font-size: 13px; font-weight: 600; }
.mcp-defaultBody { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.mcp-defaultPill { flex: none; padding: 3px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 600; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); }
.mcp-defaultPill[data-fallback="deny"] { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 16%, transparent); color: var(--dsw-alias-state-error-primary); }
.mcp-defaultPill[data-fallback="ask"] { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 18%, transparent); color: var(--dsw-alias-state-warn-primary); }
.mcp-defaultPill[data-fallback="allow"] { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 16%, transparent); color: var(--dsw-alias-state-success-primary); }
.mcp-toolDesc { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.45; }
.mcp-toolParams { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.mcp-toolParamsSummary { min-width: 0; color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; line-height: 1.45; overflow-wrap: anywhere; }
.mcp-toolParamsToggle { flex: none; padding: 0; border: 0; background: none; color: var(--dsw-alias-brand-primary); font: inherit; font-size: 11.5px; cursor: pointer; white-space: nowrap; }
.mcp-toolParamsToggle:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; border-radius: 4px; }
.mcp-toolSchema { margin: 2px 0 0; padding: 10px 12px; border-radius: 8px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; line-height: 1.45; overflow: auto; max-height: 220px; white-space: pre; }
.mcp-toolsEmpty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; padding: 28px 16px; border: 0.5px dashed var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-2); text-align: center; }
.mcp-toolsEmptyTitle { font-weight: 700; }
.mcp-toolsEmptyBody { color: var(--dsw-alias-label-secondary); font-size: 12px; }
.mcp-empty { flex: 1; display: flex; align-items: center; justify-content: center; padding: 32px 20px; }
.mcp-emptyCard { display: flex; flex-direction: column; align-items: center; gap: 12px; width: min(520px, 100%); padding: 32px 24px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 16px; background: var(--dsw-alias-bg-layer-1); text-align: center; }
.mcp-emptyIcon { display: flex; align-items: center; justify-content: center; width: 52px; height: 52px; border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent); color: var(--dsw-alias-brand-primary); font-weight: 700; }
.mcp-emptyTitle { font-size: 16px; font-weight: 700; }
.mcp-emptyBody { color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.55; }
.mcp-status { display: flex; flex-direction: column; gap: 4px; margin: 0 24px; padding: 10px 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); font-size: 12px; }
.mcp-statusTitle { font-weight: 500; }
.mcp-status--warn { border-color: var(--dsw-alias-state-warn-primary); }
.mcp-status--warn .mcp-statusTitle { color: var(--dsw-alias-state-warn-primary); }
.mcp-status--error { border-color: var(--dsw-alias-state-error-primary); }
.mcp-status--error .mcp-statusTitle { color: var(--dsw-alias-state-error-primary); }
.mcp-statusPath { color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; overflow-wrap: anywhere; }
.mcp-page--form, .mcp-page--diag { padding: 20px 24px 28px; display: flex; flex-direction: column; gap: 14px; min-height: 100%; }
.mcp-formHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.mcp-formBody { display: flex; gap: 18px; align-items: flex-start; flex-wrap: wrap; }
.mcp-formCard { display: flex; flex-direction: column; gap: 14px; flex: 1 1 420px; max-width: 720px; padding: 18px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.mcp-formSide { display: flex; flex-direction: column; gap: 12px; width: min(320px, 100%); flex: 0 1 320px; }
.mcp-label { display: flex; flex-direction: column; gap: 7px; font-size: 12px; font-weight: 700; color: var(--dsw-alias-label-secondary); }
.mcp-hint { font-weight: 400; color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
.mcp-input, .mcp-textarea { width: 100%; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; font-weight: 500; }
.mcp-input { height: 38px; padding: 0 12px; }
.mcp-textarea { min-height: 88px; padding: 10px 12px; resize: vertical; line-height: 1.5; }
.mcp-textarea--import { min-height: 320px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
.mcp-input:focus-visible, .mcp-textarea:focus-visible { outline: none; border-color: var(--dsw-alias-brand-primary); }
.mcp-seg { display: flex; gap: 8px; }
.mcp-segBtn { height: 34px; padding: 0 14px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; cursor: pointer; }
.mcp-segBtn[data-active="true"],
.mcp-segBtn[data-active="true"]:hover {
  border-color: transparent;
  background: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-bg-base);
  font-weight: 700;
}
.mcp-advanced { display: flex; flex-direction: column; gap: 10px; padding: 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-2); }
.mcp-advancedTitle { font-size: 13px; font-weight: 700; color: var(--dsw-alias-label-primary); }
.mcp-advancedRow { display: flex; gap: 12px; flex-wrap: wrap; }
.mcp-advancedRow > * { flex: 1 1 140px; }
.mcp-reconnectRow { display: flex; align-items: center; justify-content: space-between; height: 38px; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-weight: 500; }
.mcp-check { display: inline-flex; align-items: center; gap: 8px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.mcp-previewCard, .mcp-noteCard { display: flex; flex-direction: column; gap: 8px; padding: 14px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.mcp-previewTitle, .mcp-noteTitle { font-size: 13px; font-weight: 700; }
.mcp-noteBody { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; }
.mcp-previewCode { margin: 0; padding: 12px; border-radius: 8px; background: #0f172a; color: #e2e8f0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.55; white-space: pre-wrap; overflow: auto; }
.mcp-crumb { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.mcp-back { min-height: 26px; padding: 3px 0; border: 0; background: none; color: var(--dsw-alias-brand-primary); font: inherit; font-size: 13px; cursor: pointer; }
.mcp-back:hover { text-decoration: underline; text-underline-offset: 2px; }
.mcp-back:hover { text-decoration: underline; text-underline-offset: 2px; }
.mcp-crumbSep { color: var(--dsw-alias-label-secondary); }
.mcp-diagBody { display: flex; gap: 14px; align-items: stretch; min-height: 0; flex: 1; flex-wrap: wrap; }
.mcp-diagMain { flex: 1 1 420px; min-width: 0; display: flex; flex-direction: column; }
.mcp-diagSide { width: min(300px, 100%); flex: 0 1 300px; display: flex; flex-direction: column; gap: 12px; }
.mcp-log { display: flex; flex-direction: column; flex: 1; min-height: 360px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; overflow: hidden; background: #0f172a; }
.mcp-logHead { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 14px; border-bottom: 1px solid #1e293b; background: #111827; color: #94a3b8; font-size: 12px; font-weight: 650; }
.mcp-logBody, .mcp-exportBody { flex: 1; margin: 0; padding: 12px 14px; overflow: auto; color: #e2e8f0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.7; white-space: pre-wrap; word-break: break-word; }
.mcp-exportBody { min-height: 360px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.mcp-unmanaged { display: flex; flex-direction: column; gap: 10px; margin: 12px 24px 0; padding: 14px; border: 1px dashed color-mix(in srgb, var(--dsw-alias-state-warn-primary) 55%, var(--dsw-alias-border-l2)); border-radius: 12px; background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 9%, transparent); }
.mcp-unHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.mcp-unTitle { font-weight: 700; color: var(--dsw-alias-state-warn-primary); font-size: 13px; }
.mcp-unBody { color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.5; }
.mcp-unCount { flex: none; height: 24px; line-height: 24px; padding: 0 10px; border-radius: 999px; font-size: 11px; font-weight: 650; color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 16%, transparent); }
.mcp-unRow { display: flex; flex-direction: column; gap: 3px; padding: 9px 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); }
.mcp-unRowTop { display: flex; align-items: center; gap: 8px; }
.mcp-unName { font-size: 13px; font-weight: 650; }
.mcp-unId { flex: 1 1 auto; min-width: 0; text-align: right; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mcp-unConflict { color: var(--dsw-alias-state-warn-primary); font-size: 11px; line-height: 1.45; }
.mcp-unActions { display: flex; justify-content: flex-end; }
.mcp-adpt { display: flex; flex-direction: column; gap: 12px; margin: 12px 24px 0; padding: 16px 14px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 55%, var(--dsw-alias-border-l2)); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.mcp-adptCrumb { font-size: 11px; font-weight: 650; color: var(--dsw-alias-state-warn-primary); }
.mcp-adptTitle { font-size: 15px; font-weight: 700; }
.mcp-adptBody { font-size: 11.5px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
.mcp-adptEntry { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); }
.mcp-adptEntryTop { display: flex; align-items: center; gap: 8px; }
.mcp-adptEntryName { font-size: 13px; font-weight: 650; }
.mcp-adptEntryId { flex: 1 1 auto; min-width: 0; text-align: right; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mcp-adptEndpoint { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; color: var(--dsw-alias-label-secondary); line-height: 1.5; overflow-wrap: anywhere; }
.mcp-adptPath { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--dsw-alias-label-secondary); }
.mcp-adptPathFile { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; overflow-wrap: anywhere; }
.mcp-adptActions { display: flex; justify-content: flex-end; gap: 8px; }
.mcp-stripOk { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border: 0.5px solid color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, var(--dsw-alias-border-l2)); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, transparent); font-size: 12.5px; line-height: 1.45; }
/* 窄档：一屏一栏。列表让位给详情，详情顶部有返回；页面跟着会话列滚动，不再自己占满一屏。 */
.mcp-page--push { height: auto; }
.mcp-page--push .mcp-shell { height: auto; }
.mcp-split--push { flex-direction: column; overflow: visible; }
.mcp-split--push .mcp-master {
  width: 100%;
  max-height: none;
  overflow: visible;
  border-right: 0;
  border-bottom: 0;
  background: var(--dsw-alias-bg-layer-1);
}
.mcp-split--push .mcp-detailPane { flex: 0 0 auto; overflow: visible; padding: 12px 16px calc(20px + env(safe-area-inset-bottom)); }
.mcp-detailCrumb { display: flex; align-items: center; gap: 8px; padding-bottom: 4px; }
.mcp-page--push .mcp-header { padding: 14px 16px 12px; }
.mcp-page--push .mcp-status { margin: 0 16px; }
.mcp-page--push .mcp-unmanaged { margin: 12px 16px 0; }

/* 触屏：按钮与分段控件抬到 32px 以上，输入框用 16px 字号（低于它 iOS 聚焦时会放大整页），工具名与权限控件换行显示。 */
@media (hover: none), (pointer: coarse) {
  .mcp-btn { height: 36px; }
  .mcp-chip, .mcp-masterTools .mcp-chip { height: 32px; padding: 0 11px; }
  .mcp-row { padding: 14px; }
  .mcp-search, .mcp-masterTools .mcp-search { height: 36px; font-size: 16px; }
  .mcp-input, .mcp-textarea, .mcp-toolSearch { font-size: 16px; }
  .mcp-input { height: 36px; }
  .mcp-permSeg { height: 32px; padding: 0 10px; }
  .mcp-bulk { height: 32px; }
  .mcp-toolTop { flex-wrap: wrap; }
  .mcp-field { flex-direction: column; align-items: flex-start; gap: 2px; }
  .mcp-fieldValue { text-align: left; }
  .mcp-back, .mcp-linkBtn { min-height: 32px; }
  .mcp-toolParamsToggle { min-height: 28px; }
}
`;
		// src/mcp-manager/draft.ts
		/**
		* Pure form / display helpers for the MCP manager tab.
		*
		* These are the functions a table cannot lie about: how a server becomes a
		* draft, how a draft becomes a payload, and how the list filters. Kept out of
		* the renderer so they can be tested without a DOM.
		*
		* @module dsh-session-map/mcp-manager/draft
		*/
		/** Format one ISO timestamp as local wall-clock time. */
		function formatClock$1(iso) {
			if (iso === null) return null;
			const date = new Date(iso);
			if (Number.isNaN(date.getTime())) return null;
			return date.toLocaleTimeString("zh-CN", { hour12: false });
		}
		/** Human label for a connection state. */
		function stateLabel(state) {
			switch (state) {
				case "online": return COPY$4.stateOnline;
				case "auth": return COPY$4.stateAuth;
				case "idle": return COPY$4.stateIdle;
				case "down": return COPY$4.stateDown;
				case "off": return COPY$4.stateOff;
			}
		}
		/** One-line meta under a list row. */
		function serverMeta$1(server) {
			const parts = [server.transport === "http" ? server.url : [server.command, ...server.args].filter(Boolean).join(" ")];
			if (server.state === "online" && server.tools > 0) parts.push(`工具 ${server.tools}`);
			if (server.message !== "") parts.push(server.message);
			else parts.push(stateLabel(server.state));
			return parts.filter(Boolean).join(" · ");
		}
		/** Format KEY=VALUE map for display / form seed. */
		function mapToLines(map) {
			return Object.entries(map).map(([key, value]) => `${key}=${value}`).join("\n");
		}
		/** Parse KEY=VALUE lines into a string map. */
		function linesToMap(text) {
			const out = {};
			for (const raw of text.split("\n")) {
				const line = raw.trim();
				if (line === "") continue;
				const eq = line.indexOf("=");
				if (eq <= 0) continue;
				const key = line.slice(0, eq).trim();
				if (key === "") continue;
				out[key] = line.slice(eq + 1);
			}
			return out;
		}
		/** Seed a form draft from an existing server or empty defaults. */
		function draftFromServer(server) {
			if (server === null) return {
				id: void 0,
				name: "",
				transport: "stdio",
				enabled: true,
				command: "",
				argsText: "",
				envText: "",
				cwd: "",
				url: "",
				headersText: "",
				timeoutMs: String(MCP_DEFAULT_TIMEOUT_MS),
				reconnectEnabled: true
			};
			return {
				id: server.id,
				name: server.name,
				transport: server.transport,
				enabled: server.enabled,
				command: server.command,
				argsText: server.args.join("\n"),
				envText: mapToLines(server.env),
				cwd: server.cwd,
				url: server.url,
				headersText: mapToLines(server.headers),
				timeoutMs: String(server.timeoutMs),
				reconnectEnabled: server.reconnectEnabled
			};
		}
		/** Build a normalize-ready payload from the draft. */
		function inputFromDraft(draft) {
			const timeoutRaw = Number(draft.timeoutMs);
			const timeoutMs = Number.isFinite(timeoutRaw) && timeoutRaw > 0 ? Math.round(timeoutRaw) : void 0;
			if (draft.transport === "http") return normalizeServerInput({
				...draft.id !== void 0 ? { id: draft.id } : {},
				name: draft.name,
				transport: "http",
				enabled: draft.enabled,
				url: draft.url,
				headers: linesToMap(draft.headersText),
				...timeoutMs !== void 0 ? { timeoutMs } : {},
				reconnectEnabled: draft.reconnectEnabled
			});
			return normalizeServerInput({
				...draft.id !== void 0 ? { id: draft.id } : {},
				name: draft.name,
				transport: "stdio",
				enabled: draft.enabled,
				command: draft.command,
				args: draft.argsText.split("\n").map((line) => line.trim()).filter((line) => line.length > 0),
				env: linesToMap(draft.envText),
				cwd: draft.cwd,
				...timeoutMs !== void 0 ? { timeoutMs } : {},
				reconnectEnabled: draft.reconnectEnabled
			});
		}
		/** YAML-ish preview fragment for the form side panel. */
		function previewYaml(draft) {
			const lines = [`- id: ${draft.id ?? `mcp-session-map-${draft.name || "…"}`}`, `  name: '${MCP_CLIENT_PACKAGE}'`];
			if (!draft.enabled) lines.push("  disabled: true");
			lines.push("  config:");
			lines.push(`    serverName: ${draft.name || "…"}`);
			if (draft.transport === "http") {
				lines.push("    transport: streamable-http");
				lines.push(`    url: ${draft.url || "…"}`);
			} else {
				lines.push("    transport: stdio");
				lines.push(`    command: ${draft.command || "…"}`);
				const args = draft.argsText.split("\n").map((line) => line.trim()).filter(Boolean);
				if (args.length > 0) {
					lines.push("    args:");
					for (const arg of args.slice(0, 4)) lines.push(`      - ${arg}`);
					if (args.length > 4) lines.push(`      # … +${args.length - 4}`);
				}
			}
			return lines.join("\n");
		}
		/** Whether a server matches the search box. */
		function matchesSearch(server, query) {
			if (query === "") return true;
			return [
				server.name,
				server.command,
				server.url,
				...server.args,
				server.message
			].join(" ").toLowerCase().includes(query.toLowerCase());
		}
		/** Whether a server matches a filter chip. */
		function matchesFilter(server, filter) {
			switch (filter) {
				case "all": return true;
				case "online": return server.state === "online";
				case "auth": return server.state === "auth" || server.oauth;
				case "off": return !server.enabled || server.state === "off";
			}
		}
		/** Count servers for one filter chip. */
		function filterCount(servers, filter) {
			return servers.filter((server) => matchesFilter(server, filter)).length;
		}
		// src/mcp-manager/runtime.ts
		/** Absolute same-origin URL, or the path under SSR/tests. */
		function routeUrl$1(path) {
			const base = typeof document === "undefined" ? void 0 : document.baseURI;
			return base === void 0 ? path : new URL(path, base).toString();
		}
		/** Whether an unknown thrown value is an abort. */
		function isAbortError$4(error) {
			return typeof error === "object" && error !== null && error.name === "AbortError";
		}
		/** Whether the caller's signal cancelled the request. */
		function aborted(signal, error) {
			return signal.aborted || isAbortError$4(error);
		}
		/** Untyped body to one envelope type after a shape guard. */
		function envelopeOf(body) {
			if (typeof body !== "object" || body === null) throw new Error("Host 返回的 MCP 数据格式不正确");
			return body;
		}
		/** Fetch one Host route and decode its JSON body. */
		async function requestHost$1(path, request, signal) {
			try {
				const init = {
					method: request.method,
					cache: "no-store",
					signal
				};
				if (request.method === "POST") {
					init.headers = { "Content-Type": "application/json" };
					if (request.body !== void 0) init.body = JSON.stringify(request.body);
				}
				const response = await fetch(routeUrl$1(path), init);
				const text = await response.text();
				if (text === "") throw new Error(`Host 没有返回 MCP 数据（HTTP ${response.status}）`);
				try {
					return JSON.parse(text);
				} catch {
					throw new Error(`Host 返回了无法解析的响应（HTTP ${response.status}）`);
				}
			} catch (error) {
				if (aborted(signal, error)) throw error;
				throw error instanceof Error ? error : new Error(String(error));
			}
		}
		/**
		* Build the tab runtime over the running page.
		* @param _ctx - browser root context (unused; same-origin HTTP only).
		*/
		function createMcpManagerRuntime(_ctx) {
			return {
				async loadState(signal, fresh) {
					return stateFromEnvelope$2(envelopeOf(await requestHost$1(`${MCP_MANAGER_ROUTE}/state${fresh === true ? "?fresh=1" : ""}`, { method: "GET" }, signal)));
				},
				async saveServer(input, signal) {
					return { warning: checkOkEnvelope(envelopeOf(await requestHost$1(`${MCP_MANAGER_ROUTE}/server`, {
						method: "POST",
						body: input
					}, signal))) };
				},
				async toggleServer(name, enabled, signal) {
					return { warning: checkOkEnvelope(envelopeOf(await requestHost$1(`${MCP_MANAGER_ROUTE}/toggle`, {
						method: "POST",
						body: {
							name,
							enabled
						}
					}, signal))) };
				},
				async reconnect(name, signal) {
					return stateFromEnvelope$2(envelopeOf(await requestHost$1(`${MCP_MANAGER_ROUTE}/reconnect`, {
						method: "POST",
						body: { name }
					}, signal)));
				},
				async removeServer(name, signal) {
					return { warning: checkOkEnvelope(envelopeOf(await requestHost$1(`${MCP_MANAGER_ROUTE}/remove`, {
						method: "POST",
						body: { name }
					}, signal))) };
				},
				async adoptUnmanaged(names, signal) {
					return adoptFromEnvelope(envelopeOf(await requestHost$1(`${MCP_MANAGER_ROUTE}/adopt`, {
						method: "POST",
						body: names === void 0 ? {} : { names }
					}, signal)));
				},
				async importText(text, signal) {
					return { warning: checkOkEnvelope(envelopeOf(await requestHost$1(`${MCP_MANAGER_ROUTE}/import`, {
						method: "POST",
						body: { text }
					}, signal))) };
				},
				async exportText(signal) {
					return exportFromEnvelope(envelopeOf(await requestHost$1(`${MCP_MANAGER_ROUTE}/export`, { method: "GET" }, signal)));
				},
				async diagnose(name, signal) {
					return diagnoseFromEnvelope(envelopeOf(await requestHost$1(`${MCP_MANAGER_ROUTE}/diagnose`, {
						method: "POST",
						body: { name }
					}, signal)));
				},
				async oauthStart(name, signal) {
					return oauthStartFromEnvelope(envelopeOf(await requestHost$1(`${MCP_MANAGER_ROUTE}/oauth/start`, {
						method: "POST",
						body: { name }
					}, signal)));
				},
				async oauthPoll(flowId, signal) {
					const query = new URLSearchParams({ flowId });
					return oauthPollFromEnvelope(envelopeOf(await requestHost$1(`${MCP_MANAGER_ROUTE}/oauth/poll?${query.toString()}`, { method: "GET" }, signal)));
				},
				async oauthRefresh(name, signal) {
					return stateFromEnvelope$2(envelopeOf(await requestHost$1(`${MCP_MANAGER_ROUTE}/oauth/refresh`, {
						method: "POST",
						body: { name }
					}, signal)));
				},
				async setToolPermission(name, tool, permission, signal) {
					return stateFromEnvelope$2(envelopeOf(await requestHost$1(`${MCP_MANAGER_ROUTE}/tools`, {
						method: "POST",
						body: {
							name,
							tool,
							permission
						}
					}, signal)));
				},
				async setAllToolPermissions(name, permission, signal) {
					return stateFromEnvelope$2(envelopeOf(await requestHost$1(`${MCP_MANAGER_ROUTE}/tools`, {
						method: "POST",
						body: {
							name,
							bulk: permission
						}
					}, signal)));
				},
				async loadSessionState(sessionId, signal) {
					const query = new URLSearchParams({ sessionId }).toString();
					return sessionStateFromEnvelope(envelopeOf(await requestHost$1(`${MCP_MANAGER_ROUTE}/session-state?${query}`, { method: "GET" }, signal)));
				},
				async setSessionHidden(sessionId, hidden, signal) {
					return sessionStateFromEnvelope(envelopeOf(await requestHost$1(`${MCP_MANAGER_ROUTE}/session-visibility`, {
						method: "POST",
						body: {
							sessionId,
							hidden
						}
					}, signal)));
				},
				async loadSessionAllowedTools(sessionId, signal) {
					const query = new URLSearchParams({ sessionId }).toString();
					return sessionAllowedToolsFromEnvelope(envelopeOf(await requestHost$1(`${MCP_MANAGER_ROUTE}/session-allows?${query}`, { method: "GET" }, signal)));
				},
				async revokeSessionAllowedTool(sessionId, server, tool, signal) {
					return sessionAllowedToolsFromEnvelope(envelopeOf(await requestHost$1(`${MCP_MANAGER_ROUTE}/session-allows/revoke`, {
						method: "POST",
						body: {
							sessionId,
							server,
							tool
						}
					}, signal)));
				},
				async setSessionDefault(enabled, signal) {
					const envelope = envelopeOf(await requestHost$1(`${MCP_MANAGER_ROUTE}/session-default`, {
						method: "POST",
						body: { enabled }
					}, signal));
					if (!envelope.ok) throw new Error(envelope.error.message);
					return envelope.defaultEnabled;
				}
			};
		}
		// src/mcp-manager/client.ts
		/** Status dot element. */
		function StatusDot(props) {
			return react.createElement("span", {
				className: props.large ? "mcp-dot mcp-dot--lg" : "mcp-dot",
				"data-state": props.state,
				"aria-hidden": true
			});
		}
		/** Transport badge. */
		function TransportBadge(props) {
			const http = props.transport === "http";
			return react.createElement("span", { className: http ? "mcp-badge mcp-badge--http" : "mcp-badge mcp-badge--stdio" }, http ? "HTTP" : "stdio");
		}
		/** Enable toggle switch. */
		function EnableSwitch(props) {
			return react.createElement("button", {
				type: "button",
				className: "mcp-switch",
				"data-on": props.enabled ? "true" : "false",
				"aria-pressed": props.enabled,
				"aria-label": COPY$4.enabled,
				disabled: props.disabled,
				onClick: (event) => {
					event.stopPropagation();
					props.onChange(!props.enabled);
				}
			});
		}
		/** One field row in the detail card. */
		function FieldRow(props) {
			return react.createElement("div", { className: [
				"mcp-field",
				props.soft ? "mcp-field--soft" : "",
				props.last ? "mcp-field--last" : ""
			].filter(Boolean).join(" ") }, react.createElement("span", { className: "mcp-fieldLabel" }, props.label), react.createElement("span", {
				className: "mcp-fieldValue",
				title: props.value
			}, props.value));
		}
		/** List row card. */
		function ServerRow(props) {
			const { server, active, busy, onSelect, onToggle } = props;
			return react.createElement("div", {
				className: server.enabled ? "mcp-row" : "mcp-row mcp-row--off",
				"data-active": active ? "true" : "false",
				role: "button",
				tabIndex: 0,
				onClick: onSelect,
				onKeyDown: (event) => {
					if (event.key !== "Enter" && event.key !== " ") return;
					event.preventDefault();
					onSelect();
				}
			}, react.createElement("div", { className: "mcp-rowTop" }, react.createElement("div", { className: "mcp-rowId" }, react.createElement(StatusDot, { state: server.state }), react.createElement("span", { className: "mcp-rowName" }, server.name), react.createElement(TransportBadge, { transport: server.transport })), react.createElement(EnableSwitch, {
				enabled: server.enabled,
				disabled: busy,
				onChange: onToggle
			})), react.createElement("div", { className: "mcp-rowMeta" }, serverMeta$1(server)));
		}
		/**
		* Bottom reserve for the measured page height, in px. The session composer and
		* the page's own bottom padding sit below the tab; without this the last rows
		* of the detail pane end up under the composer.
		*/
		const PAGE_BOTTOM_GAP = 56;
		/**
		* Floor for the measured page height, in px. Below it the page outgrows the
		* window and the document scrolls, which is how a very short window still
		* reaches the pane instead of showing only the page header.
		*/
		const PAGE_MIN_HEIGHT = 320;
		/** Display order of the three answers, weakest permission last. */
		const PERMISSIONS = [
			"allow",
			"ask",
			"deny"
		];
		/** Localized label for one permission. */
		function permissionLabel(permission) {
			if (permission === "allow") return COPY$4.permAllow;
			if (permission === "ask") return COPY$4.permAsk;
			return COPY$4.permDeny;
		}
		/**
		* Three-state control for one tool.
		*
		* Deliberately NOT a checkbox: the middle answer is a different kind of thing
		* (it runs, but only after a human says so), and a switch would hide that.
		*/
		function PermissionControl(props) {
			return react.createElement("div", {
				className: "mcp-perm",
				role: "group"
			}, ...PERMISSIONS.map((permission) => react.createElement("button", {
				key: permission,
				type: "button",
				className: "mcp-permSeg",
				"data-permission": permission,
				"data-active": permission === props.value ? "true" : "false",
				disabled: props.disabled,
				onClick: () => {
					if (permission !== props.value) props.onChange(permission);
				}
			}, permissionLabel(permission))));
		}
		/** Localized explanation of what a server's fallback does to future tools. */
		function defaultBody(fallback) {
			if (fallback === "deny") return COPY$4.permDefaultDenyBody;
			if (fallback === "ask") return COPY$4.permDefaultAskBody;
			return COPY$4.permDefaultAllowBody;
		}
		/** Detail pane for the selected server. */
		function ServerDetail(props) {
			const { server, oauthBusy, refreshBusy, actionBusy, permBusy, authUrl, onEdit, onDiagnose, onDelete, onLogin, onRefreshToken, onReconnect, onToolPermission, onAllToolPermissions } = props;
			const [toolQuery, setToolQuery] = react.useState("");
			const [expandedTools, setExpandedTools] = react.useState(() => /* @__PURE__ */ new Set());
			react.useEffect(() => {
				setToolQuery("");
				setExpandedTools(/* @__PURE__ */ new Set());
			}, [server?.id]);
			if (server === null) return react.createElement("div", { className: "mcp-detailEmpty" }, COPY$4.noSelection);
			const needsAuth = server.state === "auth" || server.oauth;
			const toolList = server.toolList ?? [];
			/** Absent until the gate manages this server; present once any answer was set. */
			const policy = server.policy;
			const toolsKnownButUnlisted = toolList.length === 0 && server.tools > 0;
			const query = toolQuery.trim().toLowerCase();
			const filteredTools = query === "" ? toolList : toolList.filter((tool) => {
				return `${tool.name}\n${tool.description}\n${formatParameterSummary(tool.parameters)}`.toLowerCase().includes(query);
			});
			const fields = [];
			fields.push(react.createElement(FieldRow, {
				key: "transport",
				label: COPY$4.fieldTransport,
				value: server.transport === "http" ? "streamable-http" : "stdio",
				soft: true
			}));
			if (server.transport === "http") {
				fields.push(react.createElement(FieldRow, {
					key: "url",
					label: COPY$4.fieldUrl,
					value: server.url || "—"
				}));
				const authHeader = server.headers.Authorization ?? server.headers.authorization;
				fields.push(react.createElement(FieldRow, {
					key: "headers",
					label: "Authorization",
					value: authHeader ?? COPY$4.unauthorizedHint,
					soft: true,
					last: true
				}));
			} else {
				fields.push(react.createElement(FieldRow, {
					key: "command",
					label: COPY$4.fieldCommand,
					value: [server.command, ...server.args].filter(Boolean).join(" ") || "—"
				}));
				const envEntries = Object.entries(server.env);
				fields.push(react.createElement(FieldRow, {
					key: "env",
					label: COPY$4.fieldEnv,
					value: envEntries.length === 0 ? "—" : envEntries.map(([key, value]) => `${key} = ${value}`).join(" · "),
					soft: true
				}));
				if (server.cwd !== "") fields.push(react.createElement(FieldRow, {
					key: "cwd",
					label: COPY$4.fieldCwd,
					value: server.cwd
				}));
				fields.push(react.createElement(FieldRow, {
					key: "timeout",
					label: COPY$4.fieldTimeout,
					value: `${server.timeoutMs.toLocaleString("en-US")} ms · 自动重连${server.reconnectEnabled ? COPY$4.reconnectOn : COPY$4.reconnectOff}`,
					last: true
				}));
			}
			return react.createElement("div", { className: "mcp-detail" }, needsAuth ? react.createElement("div", {
				className: "mcp-authBanner",
				role: "status"
			}, react.createElement("div", { className: "mcp-authText" }, react.createElement("div", { className: "mcp-authTitle" }, COPY$4.authTitle), react.createElement("div", { className: "mcp-authBody" }, COPY$4.authBody), authUrl === null ? null : react.createElement("div", { className: "mcp-authHint" }, COPY$4.loginOpenHint)), react.createElement("div", { className: "mcp-authActions" }, authUrl === null ? null : react.createElement("a", {
				className: "mcp-btn mcp-btn--authLink",
				href: authUrl,
				target: "_blank",
				rel: "noopener noreferrer"
			}, COPY$4.loginOpen), server.oauthRefreshable ? react.createElement("button", {
				type: "button",
				className: "mcp-btn",
				disabled: refreshBusy || oauthBusy || actionBusy,
				onClick: onRefreshToken
			}, refreshBusy ? COPY$4.refreshingToken : COPY$4.refreshToken) : null, react.createElement("button", {
				type: "button",
				className: "mcp-btn mcp-btn--auth",
				disabled: oauthBusy || actionBusy,
				onClick: onLogin
			}, oauthBusy ? COPY$4.loggingIn : COPY$4.login))) : null, react.createElement("div", { className: "mcp-detailHead" }, react.createElement("div", { className: "mcp-detailTitle" }, react.createElement("div", { className: "mcp-detailNameRow" }, react.createElement(StatusDot, {
				state: server.state,
				large: true
			}), react.createElement("h2", { className: "mcp-detailName" }, server.name), react.createElement("span", {
				className: "mcp-statusPill",
				"data-state": server.state
			}, stateLabel(server.state))), react.createElement("div", { className: "mcp-detailSub" }, `${COPY$4.namespacePrefix}${server.name}${COPY$4.toolsHintSuffix} · ${COPY$4.configIdPrefix}${server.id} · ${COPY$4.nsPrefix}${server.name}`)), react.createElement("div", { className: "mcp-detailActions" }, server.enabled && (server.state === "down" || server.state === "idle") ? react.createElement("button", {
				type: "button",
				className: "mcp-btn mcp-btn--primary",
				disabled: actionBusy,
				onClick: onReconnect
			}, COPY$4.reconnect) : null, react.createElement("button", {
				type: "button",
				className: "mcp-btn",
				disabled: actionBusy,
				onClick: onEdit
			}, COPY$4.edit), react.createElement("button", {
				type: "button",
				className: "mcp-btn",
				disabled: actionBusy,
				onClick: onDiagnose
			}, COPY$4.diagnose), react.createElement("button", {
				type: "button",
				className: "mcp-btn mcp-btn--danger",
				disabled: actionBusy,
				onClick: onDelete
			}, COPY$4.delete))), react.createElement("div", { className: "mcp-fields" }, ...fields), server.expressionCount > 0 ? react.createElement("div", { className: "mcp-exprNote" }, `${COPY$4.expressionPrefix}${server.expressionCount}${COPY$4.expressionSuffix}`) : null, policy === void 0 ? null : react.createElement("div", { className: "mcp-default" }, react.createElement("div", { className: "mcp-defaultText" }, react.createElement("span", { className: "mcp-defaultTitle" }, `${COPY$4.permDefaultTitlePrefix}${permissionLabel(policy.fallback)}`), react.createElement("span", { className: "mcp-defaultBody" }, defaultBody(policy.fallback))), react.createElement("span", {
				className: "mcp-defaultPill",
				"data-fallback": policy.fallback
			}, `${COPY$4.permDefaultPrefix}${permissionLabel(policy.fallback)}`)), react.createElement("div", { className: "mcp-tools" }, react.createElement("div", { className: "mcp-toolsHead" }, react.createElement("span", { className: "mcp-toolsTitle" }, `${policy === void 0 ? COPY$4.toolsTitle : COPY$4.permTitle} ${toolList.length > 0 ? toolList.length : server.tools}`), policy === void 0 ? react.createElement("span", { className: "mcp-toolsHint" }, toolList.length > 0 && query !== "" ? `${COPY$4.toolsMatchPrefix}${filteredTools.length}${COPY$4.toolsMatchMid}${toolList.length}${COPY$4.toolsMatchSuffix}` : `${COPY$4.toolsHintPrefix}${server.name}${COPY$4.toolsHintSuffix}`) : react.createElement("div", { className: "mcp-toolsBulk" }, ...PERMISSIONS.map((permission) => react.createElement("button", {
				key: permission,
				type: "button",
				className: `mcp-bulk mcp-bulk--${permission}`,
				disabled: actionBusy || permBusy,
				onClick: () => onAllToolPermissions(permission)
			}, permission === "allow" ? COPY$4.permBulkAllow : permission === "ask" ? COPY$4.permBulkAsk : COPY$4.permBulkDeny)))), policy === void 0 ? null : react.createElement("span", { className: "mcp-toolsHint" }, `${COPY$4.permAllowPrefix}${policy.allow}${COPY$4.permCountsMid}${COPY$4.permAskPrefix}${policy.ask}${COPY$4.permCountsMid}${COPY$4.permDenyPrefix}${policy.deny}${COPY$4.permCountsMid}${COPY$4.permUnnamedPrefix}${policy.unnamed}`), toolList.length === 0 ? react.createElement("div", { className: "mcp-toolsEmpty" }, react.createElement("div", { className: "mcp-toolsEmptyTitle" }, toolsKnownButUnlisted ? `${COPY$4.toolsCountOnlyTitlePrefix}${server.tools}${COPY$4.toolsCountOnlyTitleSuffix}` : COPY$4.toolsUnavailableTitle), react.createElement("div", { className: "mcp-toolsEmptyBody" }, needsAuth ? `完成登录并刷新后，这里会列出 mcp__${server.name}__* 工具` : toolsKnownButUnlisted ? `${COPY$4.toolsCountOnlyBody}（mcp__${server.name}__*）` : server.state === "down" ? COPY$4.toolsDownBody : COPY$4.toolsUnavailableBody)) : react.createElement(react.Fragment, null, react.createElement("input", {
				className: "mcp-toolSearch",
				type: "search",
				value: toolQuery,
				placeholder: COPY$4.toolsSearchPlaceholder,
				onChange: (event) => setToolQuery(event.target.value)
			}), filteredTools.length === 0 ? react.createElement("div", { className: "mcp-toolsNoMatch" }, COPY$4.toolsNoMatch) : react.createElement("div", { className: "mcp-toolList" }, ...filteredTools.map((tool, index) => {
				const paramSummary = formatParameterSummary(tool.parameters);
				const expanded = expandedTools.has(tool.name);
				const canExpand = tool.parameters !== void 0;
				return react.createElement("div", {
					key: tool.name,
					className: index % 2 === 1 ? "mcp-tool mcp-tool--soft" : "mcp-tool"
				}, react.createElement("div", { className: "mcp-toolTop" }, react.createElement("div", { className: "mcp-toolName" }, tool.name), tool.permission === void 0 ? null : react.createElement(PermissionControl, {
					value: tool.permission,
					disabled: actionBusy || permBusy,
					onChange: (next) => onToolPermission(tool.name, next)
				})), tool.description === "" ? null : react.createElement("div", { className: "mcp-toolDesc" }, tool.description), react.createElement("div", { className: "mcp-toolParams" }, react.createElement("span", { className: "mcp-toolParamsSummary" }, paramSummary === "" ? COPY$4.toolsParamsEmpty : paramSummary), canExpand ? react.createElement("button", {
					type: "button",
					className: "mcp-toolParamsToggle",
					onClick: () => {
						setExpandedTools((current) => {
							const next = new Set(current);
							if (next.has(tool.name)) next.delete(tool.name);
							else next.add(tool.name);
							return next;
						});
					}
				}, expanded ? COPY$4.toolsParamsCollapse : COPY$4.toolsParamsExpand) : null), expanded && canExpand ? react.createElement("pre", { className: "mcp-toolSchema" }, JSON.stringify(tool.parameters, null, 2)) : null);
			})))));
		}
		/** Add / edit form page. */
		function FormPage(props) {
			const { draft, onChange, editing, saving, failure, onCancel, onSave } = props;
			const set = (key, value) => {
				onChange({
					...draft,
					[key]: value
				});
			};
			const http = draft.transport === "http";
			return react.createElement("div", { className: "mcp-page mcp-page--form" }, react.createElement("style", null, MCP_MANAGER_CSS), react.createElement("div", { className: "mcp-formHead" }, react.createElement("div", { className: "mcp-head" }, react.createElement("h1", { className: "mcp-title" }, editing ? COPY$4.formEditTitle : COPY$4.formAddTitle), react.createElement("p", { className: "mcp-desc" }, COPY$4.formDesc)), react.createElement("div", { className: "mcp-toolbar" }, react.createElement("button", {
				type: "button",
				className: "mcp-btn",
				onClick: onCancel,
				disabled: saving
			}, COPY$4.cancel), react.createElement("button", {
				type: "button",
				className: "mcp-btn mcp-btn--primary",
				onClick: onSave,
				disabled: saving || !MCP_SERVER_NAME_RE.test(draft.name.trim())
			}, saving ? COPY$4.saving : COPY$4.save))), failure === null ? null : react.createElement("div", {
				className: "mcp-status mcp-status--error",
				role: "alert"
			}, react.createElement("div", { className: "mcp-statusTitle" }, failure)), react.createElement("div", { className: "mcp-formBody" }, react.createElement("div", { className: "mcp-formCard" }, react.createElement("label", { className: "mcp-label" }, COPY$4.labelName, react.createElement("input", {
				className: "mcp-input",
				value: draft.name,
				spellCheck: false,
				disabled: editing,
				onChange: (event) => {
					set("name", event.currentTarget.value);
				}
			}), react.createElement("span", { className: "mcp-hint" }, COPY$4.hintName)), react.createElement("div", { className: "mcp-label" }, COPY$4.labelTransport, react.createElement("div", { className: "mcp-seg" }, react.createElement("button", {
				type: "button",
				className: "mcp-segBtn",
				"data-active": !http ? "true" : "false",
				onClick: () => {
					set("transport", "stdio");
				}
			}, COPY$4.transportStdio), react.createElement("button", {
				type: "button",
				className: "mcp-segBtn",
				"data-active": http ? "true" : "false",
				onClick: () => {
					set("transport", "http");
				}
			}, COPY$4.transportHttp))), http ? react.createElement(react.Fragment, null, react.createElement("label", { className: "mcp-label" }, COPY$4.labelUrl, react.createElement("input", {
				className: "mcp-input",
				value: draft.url,
				spellCheck: false,
				placeholder: "https://…",
				onChange: (event) => {
					set("url", event.currentTarget.value);
				}
			})), react.createElement("label", { className: "mcp-label" }, COPY$4.labelHeaders, react.createElement("textarea", {
				className: "mcp-textarea",
				value: draft.headersText,
				spellCheck: false,
				rows: 4,
				onChange: (event) => {
					set("headersText", event.currentTarget.value);
				}
			}), react.createElement("span", { className: "mcp-hint" }, COPY$4.secretHint))) : react.createElement(react.Fragment, null, react.createElement("label", { className: "mcp-label" }, COPY$4.labelCommand, react.createElement("input", {
				className: "mcp-input",
				value: draft.command,
				spellCheck: false,
				onChange: (event) => {
					set("command", event.currentTarget.value);
				}
			})), react.createElement("label", { className: "mcp-label" }, COPY$4.labelArgs, react.createElement("textarea", {
				className: "mcp-textarea",
				value: draft.argsText,
				spellCheck: false,
				rows: 4,
				onChange: (event) => {
					set("argsText", event.currentTarget.value);
				}
			})), react.createElement("label", { className: "mcp-label" }, COPY$4.labelEnv, react.createElement("textarea", {
				className: "mcp-textarea",
				value: draft.envText,
				spellCheck: false,
				rows: 3,
				onChange: (event) => {
					set("envText", event.currentTarget.value);
				}
			}), react.createElement("span", { className: "mcp-hint" }, COPY$4.hintEnv), react.createElement("span", { className: "mcp-hint" }, COPY$4.secretHint)), react.createElement("label", { className: "mcp-label" }, COPY$4.labelCwd, react.createElement("input", {
				className: "mcp-input",
				value: draft.cwd,
				spellCheck: false,
				onChange: (event) => {
					set("cwd", event.currentTarget.value);
				}
			}))), react.createElement("div", { className: "mcp-advanced" }, react.createElement("div", { className: "mcp-advancedTitle" }, COPY$4.advanced), react.createElement("div", { className: "mcp-advancedRow" }, react.createElement("label", { className: "mcp-label" }, COPY$4.labelTimeout, react.createElement("input", {
				className: "mcp-input",
				value: draft.timeoutMs,
				inputMode: "numeric",
				onChange: (event) => {
					set("timeoutMs", event.currentTarget.value);
				}
			})), react.createElement("div", { className: "mcp-label" }, COPY$4.labelReconnect, react.createElement("div", { className: "mcp-reconnectRow" }, react.createElement("span", null, draft.reconnectEnabled ? "开启" : "关闭"), react.createElement(EnableSwitch, {
				enabled: draft.reconnectEnabled,
				onChange: (enabled) => {
					set("reconnectEnabled", enabled);
				}
			})))), react.createElement("label", { className: "mcp-check" }, react.createElement("input", {
				type: "checkbox",
				checked: draft.enabled,
				onChange: (event) => {
					set("enabled", event.currentTarget.checked);
				}
			}), COPY$4.enabled))), react.createElement("aside", { className: "mcp-formSide" }, react.createElement("div", { className: "mcp-previewCard" }, react.createElement("div", { className: "mcp-previewTitle" }, COPY$4.previewTitle), react.createElement("pre", { className: "mcp-previewCode" }, previewYaml(draft))), react.createElement("div", { className: "mcp-noteCard" }, react.createElement("div", { className: "mcp-noteTitle" }, COPY$4.formNoteTitle), react.createElement("div", { className: "mcp-noteBody" }, COPY$4.formNoteBody)))));
		}
		/** Diagnose transcript page. */
		function DiagnosePage(props) {
			const { server, text, loading, failure, onBack, onRerun, onCopy } = props;
			return react.createElement("div", { className: "mcp-page mcp-page--diag" }, react.createElement("style", null, MCP_MANAGER_CSS), react.createElement("div", { className: "mcp-formHead" }, react.createElement("div", { className: "mcp-head" }, react.createElement("div", { className: "mcp-crumb" }, react.createElement("button", {
				type: "button",
				className: "mcp-back",
				onClick: onBack
			}, COPY$4.diagnoseBack + server.name), react.createElement("span", { className: "mcp-crumbSep" }, "/"), react.createElement("h1", { className: "mcp-title" }, COPY$4.diagnoseTitle)), react.createElement("p", { className: "mcp-desc" }, COPY$4.diagnoseDesc)), react.createElement("div", { className: "mcp-toolbar" }, react.createElement("button", {
				type: "button",
				className: "mcp-btn",
				onClick: onCopy,
				disabled: text === ""
			}, COPY$4.copyLog), react.createElement("button", {
				type: "button",
				className: "mcp-btn mcp-btn--primary",
				onClick: onRerun,
				disabled: loading
			}, loading ? COPY$4.diagnosing : COPY$4.rerun))), failure === null ? null : react.createElement("div", {
				className: "mcp-status mcp-status--error",
				role: "alert"
			}, react.createElement("div", { className: "mcp-statusTitle" }, failure)), react.createElement("div", { className: "mcp-diagBody" }, react.createElement("div", { className: "mcp-diagMain" }, react.createElement("div", { className: "mcp-log" }, react.createElement("div", { className: "mcp-logHead" }, react.createElement("span", null, `transcript · ${server.transport === "http" ? "HTTP" : "stdio"}`), react.createElement("span", null, loading ? COPY$4.diagnosing : text === "" ? "—" : `${text.split("\n").length} 行`)), react.createElement("pre", { className: "mcp-logBody" }, loading && text === "" ? COPY$4.diagnosing : text === "" ? "（无输出）" : text))), react.createElement("aside", { className: "mcp-diagSide" }, react.createElement("div", { className: "mcp-noteCard" }, react.createElement("div", { className: "mcp-noteTitle" }, COPY$4.diagnoseTarget), react.createElement(FieldRow, {
				label: "serverName",
				value: server.name,
				soft: true
			}), react.createElement(FieldRow, {
				label: COPY$4.fieldTransport,
				value: server.transport === "http" ? "streamable-http" : "stdio"
			}), react.createElement(FieldRow, {
				label: server.transport === "http" ? COPY$4.fieldUrl : COPY$4.fieldCommand,
				value: server.transport === "http" ? server.url : [server.command, ...server.args].filter(Boolean).join(" "),
				last: true
			})), react.createElement("div", { className: "mcp-noteCard" }, react.createElement("div", { className: "mcp-noteTitle" }, COPY$4.diagnoseNoteTitle), react.createElement("div", { className: "mcp-noteBody" }, COPY$4.diagnoseNoteBody)))));
		}
		/** Import paste page. */
		function ImportPage(props) {
			return react.createElement("div", { className: "mcp-page mcp-page--form" }, react.createElement("style", null, MCP_MANAGER_CSS), react.createElement("div", { className: "mcp-formHead" }, react.createElement("div", { className: "mcp-head" }, react.createElement("h1", { className: "mcp-title" }, COPY$4.importTitle), react.createElement("p", { className: "mcp-desc" }, COPY$4.importDesc)), react.createElement("div", { className: "mcp-toolbar" }, react.createElement("button", {
				type: "button",
				className: "mcp-btn",
				onClick: props.onCancel,
				disabled: props.busy
			}, COPY$4.cancel), react.createElement("button", {
				type: "button",
				className: "mcp-btn mcp-btn--primary",
				onClick: props.onImport,
				disabled: props.busy || props.text.trim() === ""
			}, props.busy ? COPY$4.importing : COPY$4.importRun))), props.failure === null ? null : react.createElement("div", {
				className: "mcp-status mcp-status--error",
				role: "alert"
			}, react.createElement("div", { className: "mcp-statusTitle" }, props.failure)), react.createElement("textarea", {
				className: "mcp-textarea mcp-textarea--import",
				value: props.text,
				spellCheck: false,
				placeholder: COPY$4.importPlaceholder,
				onChange: (event) => {
					props.onChange(event.currentTarget.value);
				}
			}));
		}
		/** Export preview page. */
		function ExportPage(props) {
			return react.createElement("div", { className: "mcp-page mcp-page--form" }, react.createElement("style", null, MCP_MANAGER_CSS), react.createElement("div", { className: "mcp-formHead" }, react.createElement("div", { className: "mcp-head" }, react.createElement("h1", { className: "mcp-title" }, COPY$4.exportTitle), react.createElement("p", { className: "mcp-desc" }, "Claude / Codex 兼容的 mcpServers JSON。")), react.createElement("div", { className: "mcp-toolbar" }, react.createElement("button", {
				type: "button",
				className: "mcp-btn",
				onClick: props.onBack
			}, COPY$4.cancel), react.createElement("button", {
				type: "button",
				className: "mcp-btn",
				onClick: props.onCopy
			}, COPY$4.exportCopy), react.createElement("button", {
				type: "button",
				className: "mcp-btn mcp-btn--primary",
				onClick: props.onDownload
			}, COPY$4.exportDownload))), react.createElement("pre", { className: "mcp-logBody mcp-exportBody" }, props.text));
		}
		/** Empty state when the profile has no servers. */
		function EmptyState(props) {
			return react.createElement("div", { className: "mcp-empty" }, react.createElement("div", { className: "mcp-emptyCard" }, react.createElement("div", { className: "mcp-emptyIcon" }, "MCP"), react.createElement("div", { className: "mcp-emptyTitle" }, COPY$4.emptyTitle), react.createElement("div", { className: "mcp-emptyBody" }, COPY$4.emptyBody), react.createElement("div", { className: "mcp-emptyActions" }, react.createElement("button", {
				type: "button",
				className: "mcp-btn mcp-btn--primary",
				onClick: props.onAdd
			}, COPY$4.emptyCtaAdd), react.createElement("button", {
				type: "button",
				className: "mcp-btn",
				onClick: props.onImport
			}, COPY$4.emptyCtaImport))));
		}
		/**
		* Unmanaged-rows banner: the dashed discovery card, and the solid confirm
		* card that replaces it in place after「收编 N 台」.
		*/
		function UnmanagedBanner(props) {
			const { unmanaged, busy, patchFile, onAdopt } = props;
			const [confirming, setConfirming] = react.useState(false);
			const adoptable = unmanaged.filter((row) => row.conflict === void 0);
			if (confirming && adoptable.length > 0) return react.createElement("div", { className: "mcp-adpt" }, react.createElement("div", { className: "mcp-adptCrumb" }, COPY$4.adoptConfirmCrumb), react.createElement("div", { className: "mcp-adptTitle" }, `${COPY$4.adoptConfirmTitlePrefix}${adoptable.length}${COPY$4.adoptConfirmTitleSuffix}`), react.createElement("div", { className: "mcp-adptBody" }, COPY$4.adoptBody), ...adoptable.map((row) => react.createElement("div", {
				key: `${row.id}|${row.name}`,
				className: "mcp-adptEntry"
			}, react.createElement("div", { className: "mcp-adptEntryTop" }, react.createElement("span", { className: "mcp-adptEntryName" }, row.name), react.createElement(TransportBadge, { transport: row.transport }), react.createElement("span", {
				className: "mcp-adptEntryId",
				title: row.id
			}, row.id)), react.createElement("div", { className: "mcp-adptEndpoint" }, row.endpoint === "" ? "(未配置地址)" : row.endpoint))), react.createElement("div", { className: "mcp-adptPath" }, react.createElement("span", null, COPY$4.adoptWriteLabel), react.createElement("span", { className: "mcp-adptPathFile" }, patchFile)), react.createElement("div", { className: "mcp-adptActions" }, react.createElement("button", {
				type: "button",
				className: "mcp-btn",
				disabled: busy,
				onClick: () => {
					setConfirming(false);
				}
			}, COPY$4.cancel), react.createElement("button", {
				type: "button",
				className: "mcp-btn mcp-btn--primary",
				disabled: busy,
				onClick: onAdopt
			}, busy ? COPY$4.adopting : COPY$4.adoptGo)));
			return react.createElement("div", { className: "mcp-unmanaged" }, react.createElement("div", { className: "mcp-unHead" }, react.createElement("div", { className: "mcp-unHeadText" }, react.createElement("div", { className: "mcp-unTitle" }, `${COPY$4.unmanagedTitlePrefix}${unmanaged.length}${COPY$4.unmanagedTitleSuffix}`), react.createElement("div", { className: "mcp-unBody" }, COPY$4.unmanagedBody)), react.createElement("span", { className: "mcp-unCount" }, String(unmanaged.length))), ...unmanaged.map((row) => react.createElement("div", {
				key: `${row.id}|${row.name}`,
				className: "mcp-unRow"
			}, react.createElement("div", { className: "mcp-unRowTop" }, react.createElement("span", {
				className: "mcp-dot",
				"aria-hidden": true
			}), react.createElement("span", { className: "mcp-unName" }, row.name), react.createElement(TransportBadge, { transport: row.transport }), react.createElement("span", {
				className: "mcp-unId",
				title: row.id
			}, row.id)), row.conflict === void 0 ? null : react.createElement("div", { className: "mcp-unConflict" }, row.conflict))), adoptable.length === 0 ? null : react.createElement("div", { className: "mcp-unActions" }, react.createElement("button", {
				type: "button",
				className: "mcp-btn mcp-btn--primary",
				disabled: busy,
				onClick: () => {
					setConfirming(true);
				}
			}, `${COPY$4.adoptRun} ${adoptable.length} 台`)));
		}
		/** Master-detail list page. */
		function ListPage(props) {
			const { state, selectedName, search, filter, refreshing, updatedAt, staleFailure, actionFailure, actionWarning, actionBusy, oauthBusy, refreshBusy, authUrl, adoptNotice, defaultBusy, onSetDefault, onSearch, onFilter, onRefresh, onSelect, onToggle, onAdopt, onAdd, onImport, onExport, onEdit, onDiagnose, onDelete, onLogin, onRefreshToken, onReconnect, permBusy, onToolPermission, onAllToolPermission } = props;
			const filtered = state.servers.filter((server) => matchesFilter(server, filter) && matchesSearch(server, search));
			const selected = filtered.find((server) => server.name === selectedName) ?? state.servers.find((server) => server.name === selectedName) ?? null;
			const updated = formatClock$1(updatedAt ?? state.updatedAt);
			const showEmpty = state.servers.length === 0 && search === "" && filter === "all";
			const chips = [
				{
					id: "all",
					label: COPY$4.filterAll
				},
				{
					id: "online",
					label: COPY$4.filterOnline
				},
				{
					id: "auth",
					label: COPY$4.filterAuth
				},
				{
					id: "off",
					label: COPY$4.filterOff
				}
			];
			/**
			* The tab hands this page no height, so a flex ratio has nothing to divide:
			* measuring from the page's own top edge to the bottom of the nearest scroll
			* container is the only exact height available. Filling that height makes the
			* detail pane the one scroll region of the right column — head, fields and
			* tool list travel together — and the page itself never scrolls.
			*
			* 窄档只显示一栏，页面跟着外层的会话列滚动，不再自己占满一屏，以免出现嵌套滚动。
			*/
			const measured = useElementWidth(props.width);
			const mode = mcpPaneMode(measured.width);
			const pageRef = measured.ref;
			const fillHeight = useFillHeight(measured.ref);
			const [pageHeight, setPageHeight] = react.useState(null);
			react.useEffect(() => {
				const fit = () => {
					const element = pageRef.current;
					if (element === null || typeof window === "undefined") return;
					const top = element.getBoundingClientRect().top;
					setPageHeight(Math.max(PAGE_MIN_HEIGHT, Math.floor(window.innerHeight - top - PAGE_BOTTOM_GAP)));
				};
				fit();
				if (typeof window === "undefined") return void 0;
				window.addEventListener("resize", fit);
				return () => {
					window.removeEventListener("resize", fit);
				};
			}, [pageRef]);
			const available = fillHeight ?? pageHeight;
			const height = mode === "push" || available === null ? null : Math.max(PAGE_MIN_HEIGHT, available);
			const detailNode = react.createElement(ServerDetail, {
				server: selected,
				oauthBusy,
				refreshBusy,
				actionBusy,
				permBusy,
				authUrl,
				onEdit,
				onDiagnose,
				onDelete,
				onLogin,
				onRefreshToken,
				onReconnect: () => {
					if (selected !== null) onReconnect(selected);
				},
				onToolPermission: (tool, permission) => {
					if (selected !== null) onToolPermission(selected, tool, permission);
				},
				onAllToolPermissions: (permission) => {
					if (selected !== null) onAllToolPermission(selected, permission);
				}
			});
			return react.createElement("div", {
				className: "mcp-page" + (mode === "push" ? " mcp-page--push" : ""),
				ref: pageRef,
				"data-panes": mode,
				style: height === null ? void 0 : { height: `${String(height)}px` }
			}, react.createElement("style", null, MCP_MANAGER_CSS), react.createElement("div", { className: "mcp-shell" }, react.createElement("div", { className: "mcp-header" }, react.createElement("div", { className: "mcp-head" }, react.createElement("h1", { className: "mcp-title" }, COPY$4.title), react.createElement("p", { className: "mcp-desc" }, COPY$4.description))), state.gate?.active === true && state.gate.reason === void 0 ? null : react.createElement("div", {
				className: "mcp-status mcp-status--warn",
				role: "status"
			}, react.createElement("div", { className: "mcp-statusTitle" }, `${COPY$4.gateWarnTitle}${state.gate?.reason ?? "权限门未安装"}`)), staleFailure === null ? null : react.createElement("div", {
				className: "mcp-status mcp-status--warn",
				role: "status"
			}, react.createElement("div", { className: "mcp-statusTitle" }, COPY$4.staleFailure), react.createElement("div", { className: "mcp-statusPath" }, staleFailure)), state.unmanaged.length === 0 ? null : react.createElement(UnmanagedBanner, {
				unmanaged: state.unmanaged,
				busy: actionBusy,
				patchFile: state.patchFile,
				onAdopt
			}), actionFailure === null ? null : react.createElement("div", {
				className: "mcp-status mcp-status--error",
				role: "alert"
			}, react.createElement("div", { className: "mcp-statusTitle" }, actionFailure)), actionWarning === null ? null : react.createElement("div", {
				className: "mcp-status mcp-status--warn",
				role: "status"
			}, react.createElement("div", { className: "mcp-statusTitle" }, `${COPY$4.warningTitle}${actionWarning}`)), showEmpty ? react.createElement(EmptyState, {
				onAdd,
				onImport
			}) : react.createElement("div", { className: "mcp-split" + (mode === "push" ? " mcp-split--push" : "") }, mode === "push" && selected !== null ? null : react.createElement("div", { className: "mcp-master" }, react.createElement("div", { className: "mcp-masterTools" }, react.createElement("div", { className: "mcp-toolbar" }, react.createElement("button", {
				type: "button",
				className: "mcp-btn mcp-btn--primary",
				onClick: onAdd,
				disabled: actionBusy
			}, COPY$4.add), react.createElement("button", {
				type: "button",
				className: "mcp-btn",
				onClick: onImport,
				disabled: actionBusy
			}, COPY$4.import), react.createElement("button", {
				type: "button",
				className: "mcp-btn",
				onClick: onExport,
				disabled: actionBusy
			}, COPY$4.export), updated === null ? null : react.createElement("span", { className: "mcp-updated" }, COPY$4.updatedPrefix + updated)), react.createElement("div", { className: "mcp-toolbarRow" }, react.createElement("input", {
				className: "mcp-search",
				value: search,
				placeholder: COPY$4.searchPlaceholder,
				onChange: (event) => {
					onSearch(event.currentTarget.value);
				}
			}), react.createElement("button", {
				type: "button",
				className: "mcp-btn",
				onClick: onRefresh,
				disabled: refreshing
			}, refreshing ? COPY$4.refreshing : COPY$4.refresh)), react.createElement("div", { className: "mcp-chips" }, ...chips.map((chip) => react.createElement("button", {
				key: chip.id,
				type: "button",
				className: "mcp-chip",
				"data-active": filter === chip.id ? "true" : "false",
				onClick: () => {
					onFilter(chip.id);
				}
			}, `${chip.label} ${filterCount(state.servers, chip.id)}`))), react.createElement("div", { className: "mcp-defaultRow" }, react.createElement("div", { className: "mcp-defaultText" }, react.createElement("span", { className: "mcp-defaultLabel" }, COPY$4.defaultLabel), react.createElement("span", { className: "mcp-defaultHint" }, state.defaultEnabled ? COPY$4.defaultOn : COPY$4.defaultOff)), react.createElement("button", {
				type: "button",
				className: "mcp-switch",
				"data-on": state.defaultEnabled ? "true" : "false",
				"aria-pressed": state.defaultEnabled,
				"aria-label": COPY$4.defaultLabel,
				title: state.defaultEnabled ? COPY$4.defaultOn : COPY$4.defaultOff,
				disabled: defaultBusy,
				onClick: () => {
					onSetDefault(!state.defaultEnabled);
				}
			}))), adoptNotice === null ? null : react.createElement("div", {
				className: "mcp-stripOk",
				role: "status"
			}, react.createElement("span", {
				className: "mcp-dot",
				"data-state": "online",
				"aria-hidden": true
			}), adoptNotice), filtered.length === 0 ? react.createElement("div", { className: "mcp-noMatch" }, COPY$4.noMatch) : filtered.map((server) => react.createElement(ServerRow, {
				key: server.id,
				server,
				active: selected?.name === server.name,
				busy: actionBusy,
				onSelect: () => {
					onSelect(server.name);
				},
				onToggle: (enabled) => {
					onToggle(server, enabled);
				}
			}))), mode === "push" ? selected === null ? null : react.createElement("aside", { className: "mcp-detailPane mcp-detailPane--push" }, react.createElement("div", { className: "mcp-detailCrumb" }, react.createElement("button", {
				type: "button",
				className: "mcp-back",
				onClick: () => {
					props.onBack?.();
				}
			}, "← 返回列表")), detailNode) : react.createElement("aside", { className: "mcp-detailPane" }, detailNode))));
		}
		/**
		* Build the Conversation tab body.
		*
		* Controllers: list refresh, mutate/diagnose, and OAuth poll each own an
		* AbortController. Unmount aborts all three.
		* @param runtime - Host capabilities.
		*/
		function createMcpManagerTab(runtime) {
			function McpManagerTab(_props) {
				const [state, setState] = react.useState(null);
				const [failure, setFailure] = react.useState(null);
				const [staleFailure, setStaleFailure] = react.useState(null);
				const [actionFailure, setActionFailure] = react.useState(null);
				const [actionWarning, setActionWarning] = react.useState(null);
				const [refreshing, setRefreshing] = react.useState(false);
				const [updatedAt, setUpdatedAt] = react.useState(null);
				const [selectedName, setSelectedName] = react.useState(null);
				const [search, setSearch] = react.useState("");
				const [filter, setFilter] = react.useState("all");
				const [view, setView] = react.useState({ kind: "list" });
				const [draft, setDraft] = react.useState(draftFromServer(null));
				const [draftDirty, setDraftDirty] = react.useState(false);
				const [importText, setImportText] = react.useState("");
				const [diagText, setDiagText] = react.useState("");
				const [diagLoading, setDiagLoading] = react.useState(false);
				const [diagFailure, setDiagFailure] = react.useState(null);
				const [formFailure, setFormFailure] = react.useState(null);
				const [saving, setSaving] = react.useState(false);
				const [actionBusy, setActionBusy] = react.useState(false);
				const [oauthBusy, setOauthBusy] = react.useState(false);
				const [refreshBusy, setRefreshBusy] = react.useState(false);
				/** Login link for the server that started the flow, not whichever is selected. */
				const [authLink, setAuthLink] = react.useState(null);
				const [permBusy, setPermBusy] = react.useState(false);
				const [adoptNotice, setAdoptNotice] = react.useState(null);
				const [defaultBusy, setDefaultBusy] = react.useState(false);
				const listInFlight = react.useRef(null);
				const actionInFlight = react.useRef(null);
				const oauthInFlight = react.useRef(null);
				const permInFlight = react.useRef(null);
				const defaultInFlight = react.useRef(null);
				const hasData = react.useRef(false);
				const readState = react.useCallback(async (quiet, fresh = false) => {
					listInFlight.current?.abort();
					const controller = new AbortController();
					listInFlight.current = controller;
					setRefreshing(!quiet);
					try {
						const next = await runtime.loadState(controller.signal, fresh);
						if (controller.signal.aborted) return null;
						hasData.current = true;
						setState(next);
						setFailure(null);
						setStaleFailure(null);
						setUpdatedAt(next.updatedAt || (/* @__PURE__ */ new Date()).toISOString());
						setSelectedName((current) => {
							if (current !== null && next.servers.some((server) => server.name === current)) return current;
							return next.servers[0]?.name ?? null;
						});
						return next;
					} catch (error) {
						if (controller.signal.aborted || isAbortError$4(error)) return null;
						const message = `MCP 读取失败：${errorText$5(error)}`;
						if (hasData.current) setStaleFailure(message);
						else setFailure(message);
						return null;
					} finally {
						if (listInFlight.current === controller) {
							listInFlight.current = null;
							if (!quiet) setRefreshing(false);
						}
					}
				}, [runtime]);
				react.useEffect(() => {
					hasData.current = false;
					setState(null);
					setFailure(null);
					setStaleFailure(null);
					setActionFailure(null);
					setActionWarning(null);
					setAuthLink(null);
					setAdoptNotice(null);
					setUpdatedAt(null);
					setView({ kind: "list" });
					readState(false);
					return () => {
						listInFlight.current?.abort();
						actionInFlight.current?.abort();
						oauthInFlight.current?.abort();
						permInFlight.current?.abort();
						defaultInFlight.current?.abort();
					};
				}, [readState]);
				react.useEffect(() => {
					const timers = [];
					const onPolicyChanged = () => {
						readState(true, true);
						timers.push(setTimeout(() => {
							readState(true, true);
						}, 300));
						timers.push(setTimeout(() => {
							readState(true, true);
						}, 900));
					};
					window.addEventListener("dsh-mcp-policy-changed", onPolicyChanged);
					return () => {
						window.removeEventListener("dsh-mcp-policy-changed", onPolicyChanged);
						for (const timer of timers) clearTimeout(timer);
					};
				}, [readState]);
				/**
				* Save the profile-wide default for new Sessions.
				*
				* The Host answers the saved value, so the switch follows the file even if
				* another window changed it first.
				*/
				function setDefault(enabled) {
					defaultInFlight.current?.abort();
					const controller = new AbortController();
					defaultInFlight.current = controller;
					setDefaultBusy(true);
					setActionFailure(null);
					runtime.setSessionDefault(enabled, controller.signal).then((next) => {
						if (controller.signal.aborted) return;
						setState((current) => current === null ? current : {
							...current,
							defaultEnabled: next
						});
						window.dispatchEvent(new CustomEvent("dsh-mcp-default-changed"));
					}, (error) => {
						if (controller.signal.aborted || isAbortError$4(error)) return;
						setActionFailure(`保存默认设置失败：${errorText$5(error)}`);
					}).finally(() => {
						if (defaultInFlight.current === controller) {
							defaultInFlight.current = null;
							setDefaultBusy(false);
						}
					});
				}
				/**
				* Write one answer, or one server's whole set, and adopt the state the
				* Host returns: the write and the gate's new view come back together, so a
				* permission can never render without being enforced.
				*/
				function submitPermission(server, tool, permission) {
					const controller = new AbortController();
					permInFlight.current?.abort();
					permInFlight.current = controller;
					setPermBusy(true);
					setActionFailure(null);
					(async () => {
						try {
							const next = tool === null ? await runtime.setAllToolPermissions(server.name, permission, controller.signal) : await runtime.setToolPermission(server.name, tool, permission, controller.signal);
							if (controller.signal.aborted) return;
							setState(next);
							setUpdatedAt(next.updatedAt || (/* @__PURE__ */ new Date()).toISOString());
							if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("dsh-mcp-policy-changed"));
						} catch (error) {
							if (controller.signal.aborted || isAbortError$4(error)) return;
							setActionFailure(errorText$5(error));
						} finally {
							if (permInFlight.current === controller) {
								permInFlight.current = null;
								setPermBusy(false);
							}
						}
					})();
				}
				function setToolPermission(server, tool, permission) {
					submitPermission(server, tool, permission);
				}
				function setAllToolPermissions(server, permission) {
					if (permission === "deny" && typeof window !== "undefined") {
						const count = server.toolList?.length ?? server.tools;
						if (!window.confirm(`${COPY$4.permBulkDeny} ${String(count)} 个工具？此操作会覆盖这些工具现在的设置。`)) return;
					}
					submitPermission(server, null, permission);
				}
				function openForm(editing) {
					setDraft(draftFromServer(editing));
					setDraftDirty(false);
					setFormFailure(null);
					setView({
						kind: "form",
						editing
					});
				}
				function changeDraft(next) {
					setDraft(next);
					setDraftDirty(true);
				}
				function leaveForm() {
					if (draftDirty && typeof window !== "undefined" && !window.confirm(COPY$4.confirmDiscard)) return;
					setView({ kind: "list" });
					setFormFailure(null);
					setDraftDirty(false);
				}
				function saveForm() {
					if (saving) return;
					let input;
					try {
						input = inputFromDraft(draft);
					} catch (error) {
						setFormFailure(errorText$5(error));
						return;
					}
					const controller = new AbortController();
					actionInFlight.current?.abort();
					actionInFlight.current = controller;
					setSaving(true);
					setFormFailure(null);
					setActionWarning(null);
					(async () => {
						try {
							const result = await runtime.saveServer(input, controller.signal);
							if (controller.signal.aborted) return;
							setActionWarning(result.warning?.message ?? null);
							setDraftDirty(false);
							setView({ kind: "list" });
							setSelectedName(input.name);
							await readState(true);
						} catch (error) {
							if (controller.signal.aborted || isAbortError$4(error)) return;
							setFormFailure(errorText$5(error));
						} finally {
							if (actionInFlight.current === controller) {
								actionInFlight.current = null;
								setSaving(false);
							}
						}
					})();
				}
				function toggle(server, enabled) {
					const controller = new AbortController();
					actionInFlight.current?.abort();
					actionInFlight.current = controller;
					setActionBusy(true);
					setActionFailure(null);
					setActionWarning(null);
					(async () => {
						try {
							const result = await runtime.toggleServer(server.name, enabled, controller.signal);
							if (controller.signal.aborted) return;
							setActionWarning(result.warning?.message ?? null);
							await readState(true);
						} catch (error) {
							if (controller.signal.aborted || isAbortError$4(error)) return;
							setActionFailure(errorText$5(error));
						} finally {
							if (actionInFlight.current === controller) {
								actionInFlight.current = null;
								setActionBusy(false);
							}
						}
					})();
				}
				function removeSelected() {
					const server = state?.servers.find((item) => item.name === selectedName);
					if (server === void 0 || actionBusy) return;
					if (typeof window !== "undefined" && !window.confirm(`${COPY$4.confirmDelete}${server.name}${COPY$4.confirmDeleteSuffix}`)) return;
					const controller = new AbortController();
					actionInFlight.current?.abort();
					actionInFlight.current = controller;
					setActionBusy(true);
					setActionFailure(null);
					setActionWarning(null);
					(async () => {
						try {
							const result = await runtime.removeServer(server.name, controller.signal);
							if (controller.signal.aborted) return;
							setActionWarning(result.warning?.message ?? null);
							setAuthLink(null);
							setSelectedName(null);
							await readState(true);
						} catch (error) {
							if (controller.signal.aborted || isAbortError$4(error)) return;
							setActionFailure(errorText$5(error));
						} finally {
							if (actionInFlight.current === controller) {
								actionInFlight.current = null;
								setActionBusy(false);
							}
						}
					})();
				}
				function reconnect(server) {
					if (actionBusy) return;
					const controller = new AbortController();
					actionInFlight.current?.abort();
					actionInFlight.current = controller;
					setActionBusy(true);
					setActionFailure(null);
					setActionWarning(null);
					(async () => {
						try {
							const next = await runtime.reconnect(server.name, controller.signal);
							if (controller.signal.aborted) return;
							hasData.current = true;
							setState(next);
							setFailure(null);
							setStaleFailure(null);
							setUpdatedAt(next.updatedAt || (/* @__PURE__ */ new Date()).toISOString());
						} catch (error) {
							if (controller.signal.aborted || isAbortError$4(error)) return;
							setActionFailure(errorText$5(error));
						} finally {
							if (actionInFlight.current === controller) {
								actionInFlight.current = null;
								setActionBusy(false);
							}
						}
					})();
				}
				function adopt() {
					if (actionBusy) return;
					const controller = new AbortController();
					actionInFlight.current?.abort();
					actionInFlight.current = controller;
					setActionBusy(true);
					setActionFailure(null);
					(async () => {
						try {
							const result = await runtime.adoptUnmanaged(void 0, controller.signal);
							if (controller.signal.aborted) return;
							const adoptedText = result.adopted.length > 0 ? `${COPY$4.adoptDonePrefix}${result.adopted.length}${COPY$4.adoptDoneNamesMid}${result.adopted.join("、")}${COPY$4.adoptDoneSuffix}` : "";
							const skippedText = result.skipped.length > 0 ? `${result.adopted.length > 0 ? COPY$4.adoptSkippedMid : ""}${result.skipped.map((item) => `${item.name} ${item.reason}`).join("、")}${COPY$4.adoptSkippedSuffix}` : "";
							setAdoptNotice(adoptedText === "" && skippedText === "" ? COPY$4.adoptNoneFound : `${adoptedText}${skippedText}`);
							await readState(true);
						} catch (error) {
							if (controller.signal.aborted || isAbortError$4(error)) return;
							setActionFailure(errorText$5(error));
						} finally {
							if (actionInFlight.current === controller) {
								actionInFlight.current = null;
								setActionBusy(false);
							}
						}
					})();
				}
				function runDiagnose(server) {
					setView({
						kind: "diagnose",
						server
					});
					setDiagText("");
					setDiagFailure(null);
					const controller = new AbortController();
					actionInFlight.current?.abort();
					actionInFlight.current = controller;
					setDiagLoading(true);
					(async () => {
						try {
							const result = await runtime.diagnose(server.name, controller.signal);
							if (controller.signal.aborted) return;
							setDiagText(result.text);
						} catch (error) {
							if (controller.signal.aborted || isAbortError$4(error)) return;
							setDiagFailure(errorText$5(error));
						} finally {
							if (actionInFlight.current === controller) {
								actionInFlight.current = null;
								setDiagLoading(false);
							}
						}
					})();
				}
				function startLogin() {
					const server = state?.servers.find((item) => item.name === selectedName);
					if (server === void 0 || oauthBusy) return;
					const controller = new AbortController();
					oauthInFlight.current?.abort();
					oauthInFlight.current = controller;
					setOauthBusy(true);
					setActionFailure(null);
					setActionWarning(null);
					(async () => {
						try {
							const start = await runtime.oauthStart(server.name, controller.signal);
							if (controller.signal.aborted) return;
							setAuthLink({
								name: server.name,
								url: start.authorizationUrl
							});
							for (;;) {
								if (controller.signal.aborted) return;
								await new Promise((resolve) => {
									const timer = setTimeout(resolve, 1500);
									controller.signal.addEventListener("abort", () => {
										clearTimeout(timer);
										resolve();
									}, { once: true });
								});
								if (controller.signal.aborted) return;
								const poll = await runtime.oauthPoll(start.flowId, controller.signal);
								if (controller.signal.aborted) return;
								if (poll.status === "pending") continue;
								if (poll.status === "error") {
									setActionFailure(poll.message ?? "OAuth 失败");
									setAuthLink(null);
									break;
								}
								setAuthLink(null);
								await readState(true);
								break;
							}
						} catch (error) {
							if (controller.signal.aborted || isAbortError$4(error)) return;
							setActionFailure(errorText$5(error));
							setAuthLink(null);
						} finally {
							if (oauthInFlight.current === controller) {
								oauthInFlight.current = null;
								setOauthBusy(false);
							}
						}
					})();
				}
				/** Replace an expired token with the stored refresh token. */
				function refreshOAuth() {
					const server = state?.servers.find((item) => item.name === selectedName);
					if (server === void 0 || refreshBusy) return;
					const controller = new AbortController();
					oauthInFlight.current?.abort();
					oauthInFlight.current = controller;
					setRefreshBusy(true);
					setActionFailure(null);
					setActionWarning(null);
					(async () => {
						try {
							const next = await runtime.oauthRefresh(server.name, controller.signal);
							if (controller.signal.aborted) return;
							hasData.current = true;
							setState(next);
							setFailure(null);
							setStaleFailure(null);
							setAuthLink(null);
							setUpdatedAt(next.updatedAt || (/* @__PURE__ */ new Date()).toISOString());
						} catch (error) {
							if (controller.signal.aborted || isAbortError$4(error)) return;
							setActionFailure(errorText$5(error));
						} finally {
							if (oauthInFlight.current === controller) {
								oauthInFlight.current = null;
								setRefreshBusy(false);
							}
						}
					})();
				}
				function runImport() {
					if (saving) return;
					const controller = new AbortController();
					actionInFlight.current?.abort();
					actionInFlight.current = controller;
					setSaving(true);
					setFormFailure(null);
					setActionWarning(null);
					(async () => {
						try {
							const result = await runtime.importText(importText, controller.signal);
							if (controller.signal.aborted) return;
							setActionWarning(result.warning?.message ?? null);
							setImportText("");
							setView({ kind: "list" });
							await readState(true);
						} catch (error) {
							if (controller.signal.aborted || isAbortError$4(error)) return;
							setFormFailure(errorText$5(error));
						} finally {
							if (actionInFlight.current === controller) {
								actionInFlight.current = null;
								setSaving(false);
							}
						}
					})();
				}
				function runExport() {
					const controller = new AbortController();
					actionInFlight.current?.abort();
					actionInFlight.current = controller;
					setActionBusy(true);
					setActionFailure(null);
					(async () => {
						try {
							const result = await runtime.exportText(controller.signal);
							if (controller.signal.aborted) return;
							setView({
								kind: "export",
								text: result.text
							});
						} catch (error) {
							if (controller.signal.aborted || isAbortError$4(error)) return;
							setActionFailure(errorText$5(error));
						} finally {
							if (actionInFlight.current === controller) {
								actionInFlight.current = null;
								setActionBusy(false);
							}
						}
					})();
				}
				async function copyText(text) {
					try {
						if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
					} catch {}
				}
				function downloadText(text) {
					if (typeof document === "undefined") return;
					const blob = new Blob([text], { type: "application/json;charset=utf-8" });
					const url = URL.createObjectURL(blob);
					const anchor = document.createElement("a");
					anchor.href = url;
					anchor.download = "mcpServers.json";
					anchor.click();
					URL.revokeObjectURL(url);
				}
				if (state === null) return react.createElement("div", { className: "mcp-page" }, react.createElement("style", null, MCP_MANAGER_CSS), react.createElement("div", { className: "mcp-shell" }, react.createElement("div", { className: "mcp-header" }, react.createElement("div", { className: "mcp-head" }, react.createElement("h1", { className: "mcp-title" }, COPY$4.title), react.createElement("p", { className: "mcp-desc" }, COPY$4.description))), failure === null ? react.createElement("div", {
					className: "mcp-loading",
					role: "status"
				}, COPY$4.loading) : react.createElement("div", {
					className: "mcp-status mcp-status--error",
					role: "alert"
				}, react.createElement("div", { className: "mcp-statusTitle" }, failure), react.createElement("div", { className: "mcp-statusActions" }, react.createElement("button", {
					type: "button",
					className: "mcp-btn",
					onClick: () => {
						readState(false);
					}
				}, COPY$4.retry)))));
				if (view.kind === "form") return react.createElement(FormPage, {
					draft,
					onChange: changeDraft,
					editing: view.editing !== null,
					saving,
					failure: formFailure,
					onCancel: leaveForm,
					onSave: saveForm
				});
				if (view.kind === "diagnose") return react.createElement(DiagnosePage, {
					server: view.server,
					text: diagText,
					loading: diagLoading,
					failure: diagFailure,
					onBack: () => {
						setView({ kind: "list" });
					},
					onRerun: () => {
						runDiagnose(view.server);
					},
					onCopy: () => {
						copyText(diagText);
					}
				});
				if (view.kind === "import") return react.createElement(ImportPage, {
					text: importText,
					onChange: setImportText,
					busy: saving,
					failure: formFailure,
					onCancel: () => {
						setView({ kind: "list" });
						setFormFailure(null);
					},
					onImport: runImport
				});
				if (view.kind === "export") return react.createElement(ExportPage, {
					text: view.text,
					onBack: () => {
						setView({ kind: "list" });
					},
					onCopy: () => {
						copyText(view.text);
					},
					onDownload: () => {
						downloadText(view.text);
					}
				});
				const selected = state.servers.find((server) => server.name === selectedName) ?? null;
				return react.createElement(ListPage, {
					state,
					selectedName,
					search,
					filter,
					refreshing,
					updatedAt,
					staleFailure,
					actionFailure,
					actionWarning,
					actionBusy,
					oauthBusy,
					refreshBusy,
					authUrl: authLink !== null && authLink.name === selectedName ? authLink.url : null,
					permBusy,
					adoptNotice,
					defaultBusy,
					onSetDefault: setDefault,
					onSearch: setSearch,
					onFilter: setFilter,
					onRefresh: () => {
						setAdoptNotice(null);
						readState(false, true);
					},
					onSelect: setSelectedName,
					onToggle: toggle,
					onAdopt: adopt,
					onReconnect: reconnect,
					onToolPermission: setToolPermission,
					onAllToolPermission: setAllToolPermissions,
					onAdd: () => {
						openForm(null);
					},
					onImport: () => {
						setImportText("");
						setFormFailure(null);
						setView({ kind: "import" });
					},
					onExport: runExport,
					onEdit: () => {
						if (selected !== null) openForm(selected);
					},
					onDiagnose: () => {
						if (selected !== null) runDiagnose(selected);
					},
					onDelete: removeSelected,
					onLogin: startLogin,
					onRefreshToken: refreshOAuth,
					onBack: () => {
						setSelectedName(null);
					}
				});
			}
			return McpManagerTab;
		}
		// src/mcp-manager/approval-overlay.ts
		/** Poll interval while the client is mounted. */
		const POLL_MS$1 = 800;
		/** Read one optional service from a context without an inject requirement. */
		function lookup$2(ctx, name) {
			return ctx.get(name);
		}
		/** Same-origin URL for one manager route. */
		function routeUrl(path) {
			const base = typeof document === "undefined" ? void 0 : document.baseURI;
			return base === void 0 ? path : new URL(path, base).toString();
		}
		/** One pending request plus its answer channel and queue position. */
		var McpApprovalInteraction = class {
			key;
			kind = "approval";
			sessionId;
			view;
			/** Pending count for the same Session, for the `1 / N` label. */
			count;
			#answer;
			constructor(view, count, answer) {
				this.key = view.id;
				this.sessionId = view.sessionId;
				this.view = view;
				this.count = count;
				this.#answer = answer;
			}
			/** Grant once, refuse, allow for this Session only, or persist this tool as 放行. */
			answer(decision) {
				return this.#answer(decision);
			}
		};
		/** Uppercase first character for the server avatar. */
		function initial(name) {
			return name.slice(0, 1).toUpperCase() || "M";
		}
		/** One argument row inside the parameter block. */
		function fieldRow(field, index) {
			return react.createElement("div", {
				key: `field-${String(index)}`,
				className: "mcp-appr-field"
			}, react.createElement("span", { className: "mcp-appr-fieldKey" }, field.key), react.createElement("span", { className: "mcp-appr-fieldValue" }, field.value));
		}
		/** The approval card rendered in the composer seat. */
		function McpApprovalComposer(props) {
			const interaction = props.matched;
			const current = interaction.view;
			const [confirming, setConfirming] = react.useState(false);
			const [busy, setBusy] = react.useState(false);
			const [failure, setFailure] = react.useState(null);
			const cardRef = react.useRef(null);
			react.useEffect(() => {
				setConfirming(false);
				setFailure(null);
			}, [current.id]);
			react.useEffect(() => {
				cardRef.current?.focus();
			}, [confirming]);
			const answer = async (decision) => {
				if (busy) return;
				setBusy(true);
				setFailure(null);
				try {
					await interaction.answer(decision);
					if (decision === "always" && typeof window !== "undefined") window.dispatchEvent(new CustomEvent("dsh-mcp-policy-changed", { detail: {
						server: current.server,
						tool: current.tool
					} }));
					if (decision === "session" && typeof window !== "undefined") window.dispatchEvent(new CustomEvent("dsh-mcp-session-allow-changed", { detail: {
						sessionId: current.sessionId,
						server: current.server,
						tool: current.tool
					} }));
					setConfirming(false);
				} catch (error) {
					setFailure(error instanceof Error ? error.message : String(error));
				} finally {
					setBusy(false);
				}
			};
			const onKeyDown = (event) => {
				if (event.key !== "Escape" || busy) return;
				if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
				event.preventDefault();
				event.stopPropagation();
				if (confirming) setConfirming(false);
				else answer("deny");
			};
			const head = react.createElement("div", { className: "mcp-appr-head" }, react.createElement("span", {
				className: "mcp-appr-dot",
				"aria-hidden": true
			}), react.createElement("span", { className: "mcp-appr-headLabel" }, confirming ? "确认权限变更" : "等待审批"), react.createElement("span", {
				className: "mcp-appr-sep",
				"aria-hidden": true
			}), react.createElement("span", { className: "mcp-appr-headKind" }, confirming ? "总是放行 · MCP 工具" : "MCP 工具"), react.createElement("span", { className: "mcp-appr-spacer" }), react.createElement("span", { className: "mcp-appr-count" }, `1 / ${String(interaction.count)}`));
			if (confirming) return react.createElement("div", {
				className: "mcp-appr-card",
				role: "dialog",
				"aria-modal": false,
				"aria-labelledby": "mcp-appr-title",
				tabIndex: -1,
				ref: cardRef,
				onKeyDown
			}, head, react.createElement("div", { className: "mcp-appr-body" }, react.createElement("h2", {
				id: "mcp-appr-title",
				className: "mcp-appr-title"
			}, `总是放行 ${current.tool}？`), react.createElement("p", { className: "mcp-appr-desc" }, `这次调用会立即执行，同时把 ${current.server} 上这个工具的权限从「问我」改成「放行」；以后不再弹窗，其他工具不受影响。`), react.createElement("div", { className: "mcp-appr-rule" }, react.createElement("div", { className: "mcp-appr-ruleHead" }, "将写入的规则"), fieldRow({
				key: "服务器",
				value: current.server
			}, 0), fieldRow({
				key: "工具",
				value: current.tool
			}, 1), react.createElement("div", { className: "mcp-appr-field" }, react.createElement("span", { className: "mcp-appr-fieldKey" }, "权限"), react.createElement("span", { className: "mcp-appr-fieldValue mcp-appr-fieldValue--ok" }, "问我 → 放行")), fieldRow({
				key: "写入",
				value: "mcp-tool-policy.json"
			}, 2), fieldRow({
				key: "生效",
				value: "下一次调用直接执行"
			}, 3)), react.createElement("div", { className: "mcp-appr-note" }, "这是持久化设置：重启 DSH 后仍然生效。随时可以在 MCP 页把这一项改回「问我」或「禁止」。"), failure === null ? null : react.createElement("div", {
				className: "mcp-appr-error",
				role: "alert"
			}, failure)), react.createElement("div", { className: "mcp-appr-actions" }, react.createElement("button", {
				type: "button",
				className: "mcp-appr-btn",
				disabled: busy,
				onClick: () => {
					setConfirming(false);
				}
			}, "取消"), react.createElement("button", {
				type: "button",
				className: "mcp-appr-btn mcp-appr-btn--primary",
				disabled: busy,
				onClick: () => {
					answer("always");
				}
			}, busy ? "写入中…" : "确认并总是放行")));
			return react.createElement("div", {
				className: "mcp-appr-card",
				role: "dialog",
				"aria-modal": false,
				"aria-labelledby": "mcp-appr-title",
				tabIndex: -1,
				ref: cardRef,
				onKeyDown
			}, head, react.createElement("div", { className: "mcp-appr-body" }, react.createElement("div", { className: "mcp-appr-subject" }, react.createElement("span", {
				className: "mcp-appr-avatar",
				"aria-hidden": true
			}, initial(current.server)), react.createElement("div", { className: "mcp-appr-subjectText" }, react.createElement("div", { className: "mcp-appr-serverRow" }, current.server), react.createElement("div", { className: "mcp-appr-namespace" }, current.toolName)), react.createElement("span", { className: "mcp-appr-chip mcp-appr-chip--warn" }, "工具权限 · 问我")), react.createElement("h2", {
				id: "mcp-appr-title",
				className: "mcp-appr-title"
			}, `允许执行 ${current.tool}？`), react.createElement("p", { className: "mcp-appr-desc" }, "该工具被设为「问我」。批准默认只影响这一次调用；「仅本会话允许」在本会话内不再询问，可在输入框上方撤销；「总是放行」会写入本机工具权限。"), current.fields.length === 0 ? react.createElement("pre", { className: "mcp-appr-raw" }, current.raw) : react.createElement("div", { className: "mcp-appr-params" }, react.createElement("div", { className: "mcp-appr-paramsHead" }, react.createElement("span", null, "请求参数"), react.createElement("span", { className: "mcp-appr-paramsHint" }, "由模型生成，执行前请核对")), ...current.fields.map(fieldRow), react.createElement("details", { className: "mcp-appr-details" }, react.createElement("summary", null, "完整参数"), react.createElement("pre", { className: "mcp-appr-raw" }, current.raw))), react.createElement("div", { className: "mcp-appr-source" }, react.createElement("span", null, "来源"), react.createElement("span", { className: "mcp-appr-sourceValue" }, `MCP 服务器 ${current.server}`), react.createElement("span", {
				className: "mcp-appr-sep",
				"aria-hidden": true
			}), react.createElement("span", { className: "mcp-appr-sourceRule" }, "工具权限：问我")), failure === null ? null : react.createElement("div", {
				className: "mcp-appr-error",
				role: "alert"
			}, failure)), react.createElement("div", { className: "mcp-appr-actions" }, react.createElement("div", { className: "mcp-appr-alwaysNote" }, "「仅本会话允许」可在输入框上方撤销；「总是放行」会写入本机权限"), react.createElement("button", {
				type: "button",
				className: "mcp-appr-btn mcp-appr-btn--quiet",
				disabled: busy,
				onClick: () => {
					setConfirming(true);
				}
			}, "总是放行"), react.createElement("button", {
				type: "button",
				className: "mcp-appr-btn mcp-appr-btn--danger",
				disabled: busy,
				onClick: () => {
					answer("deny");
				}
			}, "拒绝"), react.createElement("button", {
				type: "button",
				className: "mcp-appr-btn mcp-appr-btn--session",
				disabled: busy,
				onClick: () => {
					answer("session");
				}
			}, "仅本会话允许"), react.createElement("button", {
				type: "button",
				className: "mcp-appr-btn mcp-appr-btn--primary",
				disabled: busy,
				onClick: () => {
					answer("allow");
				}
			}, "允许一次")));
		}
		/** Error message from one failed answer response. */
		async function answerFailure(response) {
			const message = (await response.json().catch(() => void 0))?.error?.message;
			return typeof message === "string" ? message : `审批失败（HTTP ${String(response.status)}）`;
		}
		/** POST one decision to the Host queue. */
		async function sendAnswer(id, decision) {
			const response = await fetch(routeUrl(`${MCP_MANAGER_ROUTE}/approvals/answer`), {
				method: "POST",
				cache: "no-store",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({
					id,
					decision
				})
			});
			if (!response.ok) throw new Error(await answerFailure(response));
		}
		/**
		* Poll the Host queue, publish one pending interaction per Session, and
		* register the composer takeover.
		* @param ctx - client plugin context.
		*/
		function installMcpApprovalClient(ctx) {
			ctx.effect(() => {
				const element = document.createElement("style");
				element.textContent = MCP_APPROVAL_CSS;
				document.head.appendChild(element);
				return () => {
					element.remove();
				};
			}, "mcp-approval: stylesheet");
			ctx.inject(["slots", "uiSession"], (scope) => {
				const slots = lookup$2(scope, "slots");
				const uiSession = lookup$2(scope, "uiSession");
				if (slots === void 0 || uiSession === void 0) return;
				let publish;
				try {
					publish = uiSession.registerPendingInteraction(() => 100);
				} catch {
					publish = void 0;
				}
				if (publish === void 0) return;
				const active = /* @__PURE__ */ new Map();
				let stopped = false;
				const dismiss = (sessionId) => {
					const entry = active.get(sessionId);
					if (entry === void 0) return;
					entry.dispose();
					active.delete(sessionId);
				};
				const answerFor = (sessionId, view) => async (decision) => {
					const entry = active.get(sessionId);
					await sendAnswer(view.id, decision);
					if (entry !== void 0) entry.answered = true;
					dismiss(sessionId);
				};
				const sync = (views) => {
					const bySession = /* @__PURE__ */ new Map();
					for (const view of views) {
						const list = bySession.get(view.sessionId) ?? [];
						list.push(view);
						bySession.set(view.sessionId, list);
					}
					for (const sessionId of [...active.keys()]) {
						const first = bySession.get(sessionId)?.[0];
						if (first !== void 0 && first.id === active.get(sessionId)?.id) continue;
						dismiss(sessionId);
					}
					for (const [sessionId, list] of bySession) {
						if (active.has(sessionId)) continue;
						const view = list[0];
						if (view === void 0) continue;
						const entry = {
							id: view.id,
							interaction: new McpApprovalInteraction(view, list.length, answerFor(sessionId, view)),
							dispose: () => void 0,
							answered: false
						};
						try {
							entry.dispose = publish(entry.interaction, async () => {
								if (entry.answered) return;
								await sendAnswer(view.id, "deny").catch(() => void 0);
							});
							active.set(sessionId, entry);
						} catch {}
					}
				};
				const poll = async () => {
					if (stopped) return;
					try {
						const response = await fetch(routeUrl(`${MCP_MANAGER_ROUTE}/approvals`), { cache: "no-store" });
						if (!response.ok || stopped) return;
						const body = await response.json();
						if (body.ok !== true || !Array.isArray(body.approvals)) return;
						sync(body.approvals);
					} catch {}
				};
				poll();
				const timer = setInterval(() => {
					poll();
				}, POLL_MS$1);
				scope.effect(() => () => {
					stopped = true;
					clearInterval(timer);
					for (const sessionId of [...active.keys()]) dismiss(sessionId);
				}, "mcp-approval: queue poll");
				slots.inject("conversation.composer", () => slots.register({
					name: "conversation.composer",
					priority: 2,
					select: (props) => props.pendingInteraction instanceof McpApprovalInteraction ? props.pendingInteraction : null
				}, McpApprovalComposer));
			});
		}
		/** Styles for the composer card; every color comes from a Harness theme token. */
		const MCP_APPROVAL_CSS = `
.mcp-appr-card { display: flex; flex-direction: column; width: calc(100% - 32px); max-width: var(--dsh-composer-card-max-width, 912px); max-height: min(560px, 70vh); margin: 0 auto 8px; overflow: hidden; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-panel, 16px); background: var(--dsw-specific-input-major, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-label-primary); box-shadow: var(--dsw-elevation-soft); }
.mcp-appr-head { display: flex; align-items: center; gap: 10px; flex: none; height: 40px; padding: 0 16px; background: var(--dsw-alias-bg-layer-2); border-bottom: 1px solid var(--dsw-alias-border-l2); }
.mcp-appr-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--dsw-alias-state-warn-primary); }
.mcp-appr-headLabel { font-size: 12px; font-weight: 600; color: var(--dsw-alias-state-warn-primary); }
.mcp-appr-sep { width: 1px; height: 12px; background: var(--dsw-alias-border-l2); }
.mcp-appr-headKind, .mcp-appr-count { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.mcp-appr-count { margin-left: auto; font-size: 11px; }
.mcp-appr-spacer { flex: 1 1 0%; }
.mcp-appr-body { display: flex; flex-direction: column; gap: 12px; padding: 16px; overflow: auto; }
.mcp-appr-subject { display: flex; align-items: center; gap: 10px; }
.mcp-appr-avatar { display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 16%, transparent); color: var(--dsw-alias-state-business-primary); font-size: 15px; font-weight: 700; flex: none; }
.mcp-appr-subjectText { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.mcp-appr-serverRow { font-size: 14px; font-weight: 700; }
.mcp-appr-namespace { font-family: var(--ds-font-family-code); font-size: 11px; color: var(--dsw-alias-label-tertiary); overflow-wrap: anywhere; }
.mcp-appr-chip { margin-left: auto; padding: 4px 9px; border-radius: 999px; font-size: 11px; font-weight: 600; white-space: nowrap; }
.mcp-appr-chip--warn { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent); border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, var(--dsw-alias-border-l2)); color: var(--dsw-alias-state-warn-primary); }
.mcp-appr-title { margin: 0; font-size: 18px; font-weight: 700; line-height: 1.35; }
.mcp-appr-desc { margin: 0; font-size: 13px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
.mcp-appr-params, .mcp-appr-rule { display: flex; flex-direction: column; gap: 7px; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-layer-2); }
.mcp-appr-paramsHead, .mcp-appr-ruleHead { display: flex; align-items: center; justify-content: space-between; font-size: 11px; font-weight: 600; color: var(--dsw-alias-label-secondary); }
.mcp-appr-paramsHint { font-size: 10px; font-weight: 400; color: var(--dsw-alias-label-tertiary); }
.mcp-appr-field { display: flex; align-items: baseline; gap: 12px; }
.mcp-appr-fieldKey { width: 78px; flex: none; font-family: var(--ds-font-family-code); font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.mcp-appr-fieldValue { font-family: var(--ds-font-family-code); font-size: 12px; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.mcp-appr-fieldValue--ok { color: var(--dsw-alias-state-success-primary); }
.mcp-appr-details { margin: 0; font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.mcp-appr-details summary { cursor: pointer; }
.mcp-appr-raw { margin: 0; padding: 9px 11px; border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-family: var(--ds-font-family-code); font-size: 11px; line-height: 1.5; white-space: pre-wrap; word-break: break-word; max-height: 180px; overflow: auto; }
.mcp-appr-note { padding: 10px 11px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, var(--dsw-alias-border-l2)); border-radius: 9px; background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent); color: var(--dsw-alias-state-warn-primary); font-size: 11.5px; line-height: 1.55; }
.mcp-appr-source { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.mcp-appr-sourceValue { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.mcp-appr-sourceRule { font-size: 12px; color: var(--dsw-alias-state-warn-primary); }
.mcp-appr-error { padding: 9px 11px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l2)); border-radius: 9px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); color: var(--dsw-alias-state-error-primary); font-size: 12px; }
.mcp-appr-actions { display: flex; align-items: center; gap: 8px; flex: none; padding: 10px 16px; background: var(--dsw-alias-bg-layer-2); border-top: 1px solid var(--dsw-alias-border-l2); }
.mcp-appr-alwaysNote { flex: 1 1 0%; font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.mcp-appr-btn { height: 32px; padding: 0 14px; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm, 8px); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; white-space: nowrap; }
.mcp-appr-btn:hover:not(:disabled) { border-color: var(--dsw-alias-label-secondary); }
.mcp-appr-btn:disabled { opacity: 0.55; cursor: default; }
.mcp-appr-btn:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 1px; }
.mcp-appr-btn--danger { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l2)); }
.mcp-appr-btn--primary { background: var(--dsw-alias-button-info-fill, var(--dsw-alias-state-business-primary)); border-color: transparent; color: var(--dsw-alias-label-on-color, #ffffff); font-weight: 700; }
.mcp-appr-btn--quiet { padding: 0 8px; border-color: transparent; background: transparent; color: var(--dsw-alias-label-tertiary); font-weight: 500; }
.mcp-appr-btn--quiet:hover:not(:disabled) { border-color: transparent; background: var(--dsw-alias-interactive-bg-hover, transparent); color: var(--dsw-alias-label-primary); }
.mcp-appr-btn--session { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, var(--dsw-alias-border-l2)); color: var(--dsw-alias-state-business-primary); }
.mcp-appr-btn--session:hover:not(:disabled) { border-color: var(--dsw-alias-state-business-primary); }
@media (max-width: 720px) {
  .mcp-appr-actions { flex-wrap: wrap; }
  .mcp-appr-alwaysNote { flex-basis: 100%; order: 3; }
}
`;
		// src/ui/pointer.ts
		/**
		* 触屏输入判定。
		*
		* 与宿主自己的约定一致：`(pointer: coarse)` 表示主要输入设备没有精确指针。它决定的是交互细节（触屏上的悬浮提示怎么出现、热力图格子多大），样式层面的同类判定写在每张样式表的 `@media (hover: none), (pointer: coarse)` 里。
		*
		* @module dsh-session-map/ui/pointer
		*/
		/**
		* 当前主要输入设备是否为触屏。
		*
		* 服务端渲染与不支持 matchMedia 的环境返回 false（按鼠标处理）。窗口的输入设备可能在运行中变化（例如外接鼠标、二合一笔记本折叠），所以订阅 change 事件。
		* @returns true 表示主要输入是触屏。
		*/
		function useCoarsePointer() {
			const [coarse, setCoarse] = react.useState(false);
			react.useEffect(() => {
				if (typeof window === "undefined" || typeof window.matchMedia !== "function") return void 0;
				const query = window.matchMedia("(pointer: coarse)");
				const apply = () => {
					setCoarse(query.matches);
				};
				apply();
				query.addEventListener("change", apply);
				return () => {
					query.removeEventListener("change", apply);
				};
			}, []);
			return coarse;
		}
		// src/mcp-manager/session-glyphs.ts
		/**
		* 会话 MCP 各入口共用的小图标，全部是 `currentColor` 的内联 SVG。
		*
		* @module dsh-session-map/mcp-manager/session-glyphs
		*/
		/** 各 MCP 入口共用的包图标。 */
		function packageGlyph(className) {
			return react.createElement("svg", {
				className,
				viewBox: "0 0 24 24",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: 2,
				strokeLinecap: "round",
				strokeLinejoin: "round",
				"aria-hidden": true
			}, react.createElement("path", { d: "M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" }), react.createElement("path", { d: "M12 22V12" }), react.createElement("polyline", { points: "3.29 7 12 12 20.71 7" }), react.createElement("path", { d: "m7.5 4.27 9 5.15" }));
		}
		/** 小箭头。 */
		function caretGlyph(className, direction) {
			return react.createElement("svg", {
				className,
				viewBox: "0 0 24 24",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: 2.4,
				strokeLinecap: "round",
				strokeLinejoin: "round",
				"aria-hidden": true
			}, react.createElement("path", { d: direction === "down" ? "m6 9 6 6 6-6" : "m9 6 6 6-6 6" }));
		}
		/** 刷新图标。 */
		function refreshGlyph(className) {
			return react.createElement("svg", {
				className,
				viewBox: "0 0 24 24",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: 2,
				strokeLinecap: "round",
				strokeLinejoin: "round",
				"aria-hidden": true
			}, react.createElement("path", { d: "M3 12a9 9 0 1 0 3-6.7L3 8" }), react.createElement("path", { d: "M3 3v5h5" }));
		}
		/** 关闭图标。 */
		function closeGlyph(className) {
			return react.createElement("svg", {
				className,
				viewBox: "0 0 24 24",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: 2,
				strokeLinecap: "round",
				strokeLinejoin: "round",
				"aria-hidden": true
			}, react.createElement("path", { d: "M18 6 6 18" }), react.createElement("path", { d: "m6 6 12 12" }));
		}
		// src/mcp-manager/manager-dialog.ts
		/**
		* MCP 管理页的模态弹窗：输入框芯片的弹层与会话面板里的「本会话的 MCP」
		* 一节共用同一个弹窗，保证两处打开的页面、焦点与 Esc 行为一致。
		*
		* 弹窗挂到 `document.body`。从会话面板打开时（浮层态的会话面板点外面就会
		* 关闭），弹窗自己拦下 `pointerdown` 与 Esc，避免点弹窗里的内容或按 Esc
		* 关弹窗时把背后的会话面板一起关掉。
		*
		* @module dsh-session-map/mcp-manager/manager-dialog
		*/
		/**
		* 把 Tab 留在模态容器内；第一个和最后一个可聚焦元素互相回绕。
		* @param event - 正在处理的键盘事件。
		* @param container - 模态元素。
		*/
		function trapTabKey(event, container) {
			if (event.key !== "Tab" || container === null) return;
			const focusables = [...container.querySelectorAll("button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex=\"-1\"])")];
			const first = focusables[0];
			const last = focusables[focusables.length - 1];
			if (first === void 0 || last === void 0) {
				event.preventDefault();
				container.focus();
				return;
			}
			if (event.shiftKey) {
				if (document.activeElement === first || document.activeElement === container) {
					event.preventDefault();
					last.focus();
				}
			} else if (document.activeElement === last) {
				event.preventDefault();
				first.focus();
			}
		}
		/**
		* 渲染 MCP 管理弹窗。挂载时聚焦弹窗；Esc 只关闭最上面的这一层。
		* @param props - 管理页、会话、关闭回调与指针拦截开关。
		*/
		function McpManagerDialog({ manager: Manager, sessionId, onClose, containPointer = false }) {
			const dialogRef = react.useRef(null);
			const scrimRef = react.useRef(null);
			const closeRef = react.useRef(onClose);
			closeRef.current = onClose;
			react.useEffect(() => {
				dialogRef.current?.focus();
				const onKeyDown = (event) => {
					if (event.key === "Escape") {
						event.preventDefault();
						event.stopPropagation();
						closeRef.current();
						return;
					}
					trapTabKey(event, dialogRef.current);
				};
				document.addEventListener("keydown", onKeyDown, true);
				return () => {
					document.removeEventListener("keydown", onKeyDown, true);
				};
			}, []);
			react.useEffect(() => {
				if (!containPointer) return void 0;
				const stop = (event) => {
					event.stopPropagation();
				};
				const dialog = dialogRef.current;
				const scrim = scrimRef.current;
				dialog?.addEventListener("pointerdown", stop);
				scrim?.addEventListener("pointerdown", stop);
				return () => {
					dialog?.removeEventListener("pointerdown", stop);
					scrim?.removeEventListener("pointerdown", stop);
				};
			}, [containPointer]);
			return (0, react_dom.createPortal)(react.createElement(react.Fragment, null, react.createElement("div", {
				ref: scrimRef,
				className: "dsm-mcp__managerScrim",
				onClick: () => {
					closeRef.current();
				},
				"aria-hidden": true
			}), react.createElement("div", {
				ref: dialogRef,
				className: "dsm-mcp__manager",
				role: "dialog",
				"aria-modal": "true",
				"aria-label": "MCP 管理",
				tabIndex: -1
			}, react.createElement("div", { className: "dsm-mcp__managerHead" }, react.createElement("span", { className: "dsm-mcp__managerTitle" }, "MCP 管理"), react.createElement("button", {
				type: "button",
				className: "dsm-mcp__iconButton",
				"aria-label": "关闭 MCP 管理",
				onClick: () => {
					closeRef.current();
				}
			}, closeGlyph("dsm-mcp__glyph"))), react.createElement("div", { className: "dsm-mcp__managerBody" }, react.createElement(Manager, { sessionId })))), document.body);
		}
		// src/mcp-manager/session-store.ts
		/**
		* 会话级 MCP 可见性的共享状态。
		*
		* 输入框的 MCP 芯片弹层与会话面板里的「本会话的 MCP」一节都按会话读同一份
		* 快照：任一处切换服务器开关或批量显示/隐藏，另一处立刻看到新结果，不需要
		* 各自重新拉取。状态以会话 id 分桶；第一个订阅者出现前不发起请求，由入口在
		* 打开或挂载时调用 `refresh`。
		*
		* @module dsh-session-map/mcp-manager/session-store
		*/
		/** 尚无任何回答时的快照。 */
		const INITIAL_SESSION_SNAPSHOT = {
			state: void 0,
			phase: "loading",
			error: void 0,
			busy: void 0,
			actionError: void 0
		};
		/**
		* 建一个按会话分桶的共享状态。同一份 store 交给芯片与会话面板分节，
		* 两边就共用同一份状态。
		* @param runtime - Host 传输面。
		*/
		function createMcpSessionStore(runtime) {
			const entries = /* @__PURE__ */ new Map();
			const entryOf = (sessionId) => {
				let entry = entries.get(sessionId);
				if (entry === void 0) {
					entry = {
						snapshot: INITIAL_SESSION_SNAPSHOT,
						listeners: /* @__PURE__ */ new Set(),
						controller: void 0,
						sequence: 0
					};
					entries.set(sessionId, entry);
				}
				return entry;
			};
			const update = (entry, patch) => {
				entry.snapshot = {
					...entry.snapshot,
					...patch
				};
				for (const listener of [...entry.listeners]) listener();
			};
			return {
				getSnapshot: (sessionId) => entries.get(sessionId)?.snapshot ?? INITIAL_SESSION_SNAPSHOT,
				subscribe: (sessionId, listener) => {
					const entry = entryOf(sessionId);
					entry.listeners.add(listener);
					return () => {
						entry.listeners.delete(listener);
					};
				},
				refresh: (sessionId) => {
					const entry = entryOf(sessionId);
					if (entry.snapshot.busy !== void 0) {
						if (entry.snapshot.actionError !== void 0) update(entry, { actionError: void 0 });
						return;
					}
					entry.controller?.abort();
					const controller = new AbortController();
					const sequence = ++entry.sequence;
					entry.controller = controller;
					update(entry, {
						phase: "loading",
						actionError: void 0
					});
					runtime.loadSessionState(sessionId, controller.signal).then((next) => {
						if (sequence !== entry.sequence || controller.signal.aborted) return;
						update(entry, {
							state: next,
							phase: "ready",
							error: void 0
						});
					}, (reason) => {
						if (sequence !== entry.sequence || controller.signal.aborted) return;
						update(entry, {
							phase: "error",
							error: errorText$5(reason)
						});
					});
				},
				setHidden: (sessionId, hidden, key) => {
					const entry = entryOf(sessionId);
					if (entry.snapshot.busy !== void 0) return;
					entry.controller?.abort();
					entry.controller = void 0;
					const sequence = ++entry.sequence;
					const patch = {
						busy: key,
						actionError: void 0
					};
					if (entry.snapshot.phase === "loading") patch.phase = "ready";
					update(entry, patch);
					runtime.setSessionHidden(sessionId, hidden, new AbortController().signal).then((next) => {
						if (sequence !== entry.sequence) return;
						update(entry, {
							state: next,
							phase: "ready",
							busy: void 0
						});
					}, (reason) => {
						if (sequence !== entry.sequence) return;
						update(entry, {
							busy: void 0,
							actionError: errorText$5(reason)
						});
					});
				}
			};
		}
		/**
		* 订阅一个会话的 MCP 快照。会话 id 缺省时不订阅，返回初始快照。
		* @param store - 共享状态。
		* @param sessionId - 当前会话。
		*/
		function useMcpSessionSnapshot(store, sessionId) {
			const subscribe = react.useCallback((listener) => sessionId === void 0 ? () => {} : store.subscribe(sessionId, listener), [store, sessionId]);
			const getSnapshot = react.useCallback(() => sessionId === void 0 ? INITIAL_SESSION_SNAPSHOT : store.getSnapshot(sessionId), [store, sessionId]);
			return react.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
		}
		// src/mcp-manager/session-chip.ts
		/**
		* The composer's per-Session MCP chip.
		*
		* One compact control in `conversation.input.left` answers three questions at
		* once: which MCP servers this profile has, which ones this Session can see,
		* and which ones it should not. The Session id comes from the slot; the Host
		* answers with the inventory and the live tool counts, so a cold Session (one
		* that has not sent its first message yet) gets the same panel as a running
		* one, and a toggle written there applies to the first model step.
		*
		* The panel portals to `document.body` because the docked composer clips fixed
		* overlays; geometry is computed from the chip's rect and recomputed on resize
		* and scroll. Narrow or touch viewports get a bottom sheet instead.
		*
		* @module dsh-session-map/mcp-manager/session-chip
		*/
		/** Narrow viewport that switches the panel to a bottom sheet. */
		const SHEET_MAX_WIDTH = 640;
		/** Panel width on desktop. */
		const POPOVER_WIDTH = 352;
		/** The floating panel keeps the anchored panel's width. */
		const FLOAT_WIDTH = 352;
		/** Browser-local memory of where the user last parked the floating panel. */
		const FLOAT_STORAGE_KEY = "dsh.session-map.mcp-float";
		/**
		* The floating panel's size, falling back to the anchored width before layout.
		* @param panel - the rendered panel, when there is one.
		*/
		function panelBoxSize(panel) {
			const rect = panel?.getBoundingClientRect();
			return {
				width: rect?.width ?? FLOAT_WIDTH,
				height: rect?.height ?? 420
			};
		}
		/**
		* Keep a floating panel fully inside the viewport.
		* @param point - requested top-left corner.
		* @param size - the panel's rendered size.
		* @param viewport - the visible viewport.
		* @param margin - gap kept from every edge.
		*/
		function clampFloatPosition(point, size, viewport, margin = 8) {
			const maxLeft = Math.max(margin, viewport.width - size.width - margin);
			const maxTop = Math.max(margin, viewport.height - size.height - margin);
			return {
				left: Math.round(Math.min(Math.max(point.left, margin), maxLeft)),
				top: Math.round(Math.min(Math.max(point.top, margin), maxTop))
			};
		}
		/**
		* Read the last floating position this browser stored.
		* @returns the point, or undefined when none is usable.
		*/
		function readStoredFloat() {
			if (typeof localStorage === "undefined") return void 0;
			try {
				const raw = localStorage.getItem(FLOAT_STORAGE_KEY);
				if (raw === null) return void 0;
				const parsed = JSON.parse(raw);
				if (typeof parsed !== "object" || parsed === null) return void 0;
				const left = parsed.left;
				const top = parsed.top;
				if (typeof left !== "number" || typeof top !== "number") return void 0;
				if (!Number.isFinite(left) || !Number.isFinite(top)) return void 0;
				return {
					left,
					top
				};
			} catch {
				return;
			}
		}
		/**
		* Remember one floating position.
		* @param point - top-left corner to store.
		*/
		function storeFloat(point) {
			if (typeof localStorage === "undefined") return;
			try {
				localStorage.setItem(FLOAT_STORAGE_KEY, JSON.stringify(point));
			} catch {}
		}
		/**
		* The chip's two text runs.
		* @param state - the latest answer, or undefined while loading.
		* @param phase - that answer's lifecycle.
		*/
		function chipParts(state, phase) {
			if (state === void 0) return {
				label: "MCP",
				count: phase === "loading" ? "…" : ""
			};
			if (state.total === 0) return {
				label: "MCP",
				count: ""
			};
			return {
				label: "MCP",
				count: `${state.visible}/${state.total}`
			};
		}
		/**
		* The chip's hover title: the three numbers without opening the panel.
		* @param state - the latest answer.
		*/
		function chipTitle(state) {
			if (state === void 0) return "按会话管理 MCP";
			if (state.total === 0) return "这个 profile 还没有 MCP 服务器";
			const hidden = state.hidden.length;
			return `本会话可见 ${state.visible}/${state.total} 台 MCP，工具 ${state.tools.visible}/${state.tools.total} 个` + (hidden === 0 ? "" : `，已隐藏 ${hidden} 台`);
		}
		/**
		* Visible servers first, then the ones this Session hides, then the ones the
		* profile turned off; alphabetical inside each group.
		* @param servers - the answer's rows.
		*/
		function groupServers(servers) {
			const rank = (server) => {
				if (!server.enabled) return 2;
				return server.hidden ? 1 : 0;
			};
			return [...servers].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, "en"));
		}
		/**
		* One row's meta line.
		* @param server - the row.
		* @param compact - use the short transport label, for the narrow Session panel section.
		*/
		function serverMeta(server, compact = false) {
			const parts = [];
			if (server.transport !== void 0) parts.push(server.transport === "stdio" ? "stdio" : compact ? "HTTP" : "streamable-http");
			if (server.message !== "") parts.push(server.message);
			if (!server.enabled) {
				parts.push("在 MCP 页已关闭");
				return parts.join(" · ");
			}
			if (server.tools === 0) parts.push("没有注册工具");
			else parts.push(`${server.tools} 个工具`);
			if (server.hidden) parts.push("本会话已隐藏");
			else if (server.tools > 0 && server.visibleTools === 0) parts.push(server.policyDenied >= server.tools ? "全局策略已隐藏" : "当前预设下不可见");
			return parts.join(" · ");
		}
		/**
		* The single notice the panel shows, in priority order: an action failure, a
		* stale refresh, a gate that cannot enforce, then the all-hidden state.
		* @param input - the panel's current data and failures.
		*/
		function panelNotice(input) {
			const { state, phase, error, actionError } = input;
			if (actionError !== void 0) return {
				kind: "error",
				text: actionError
			};
			if (phase === "error" && state !== void 0 && error !== void 0) return {
				kind: "error",
				text: `刷新失败，下面还是上一次的结果：${error}`
			};
			if (state !== void 0 && (!state.gate.active || state.gate.reason !== void 0)) return {
				kind: "error",
				text: `权限门未完全生效：${state.gate.reason ?? "当前组合没有 tools / agents 服务"}`
			};
			if (state !== void 0 && state.total > 0 && everythingHidden(state)) return {
				kind: "info",
				text: state.defaultApplied && !state.defaultEnabled ? "新会话默认不启用 MCP 工具：模型只会带内置工具，打开需要的那台即可。" : "本会话的 MCP 已全部隐藏，模型只会带内置工具。"
			};
		}
		/** The summary line under the panel title. */
		function summaryText(state) {
			return `${state.visible} 台可见 · 工具 ${state.tools.visible} 个`;
		}
		/** Every enabled server name, for "hide all". */
		function allEnabledNames(state) {
			return state.servers.filter((server) => server.enabled).map((server) => server.name);
		}
		/**
		* Whether "hide all" would change anything.
		* @param state - the current answer.
		*/
		function everythingHidden(state) {
			const names = allEnabledNames(state);
			return names.length > 0 && names.every((name) => state.hidden.includes(name));
		}
		/**
		* Position the panel against the chip's current rect.
		* @param chip - the composer chip.
		* @param coarse - whether the primary pointer is a touch pointer.
		*/
		function computeAnchor(chip, coarse) {
			if (typeof window === "undefined") return void 0;
			const rect = chip.getBoundingClientRect();
			const viewport = window.innerWidth;
			if (coarse || viewport < SHEET_MAX_WIDTH) return {
				left: 0,
				bottom: 0,
				width: viewport,
				sheet: true
			};
			const width = Math.min(POPOVER_WIDTH, viewport - 16);
			return {
				left: Math.min(Math.max(8, rect.left), Math.max(8, viewport - width - 8)),
				bottom: window.innerHeight - rect.top + 8,
				width,
				sheet: false
			};
		}
		/** The inline geometry for the portalled panel. */
		function anchoredPanelStyle(anchor) {
			return anchor.sheet ? {
				left: 0,
				bottom: 0,
				width: "100%"
			} : {
				left: anchor.left,
				bottom: anchor.bottom,
				width: anchor.width
			};
		}
		/** A pop-out glyph: a frame with an arrow leaving it. */
		function popOutGlyph(className) {
			return react.createElement("svg", {
				className,
				viewBox: "0 0 24 24",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: 2,
				strokeLinecap: "round",
				strokeLinejoin: "round",
				"aria-hidden": true
			}, react.createElement("path", { d: "M8 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3" }), react.createElement("path", { d: "M21 3h-6" }), react.createElement("path", { d: "M21 3v6" }), react.createElement("path", { d: "M21 3 12 12" }));
		}
		/** A drag grip: two columns of three dots. */
		function gripGlyph(className) {
			return react.createElement("svg", {
				className,
				viewBox: "0 0 24 24",
				fill: "currentColor",
				stroke: "none",
				"aria-hidden": true
			}, [
				6,
				12,
				18
			].flatMap((y) => [9, 15].map((x) => react.createElement("circle", {
				key: `${x}-${y}`,
				cx: x,
				cy: y,
				r: 1.6
			}))));
		}
		/**
		* Build the chip bound to one runtime.
		* @param runtime - Host transport.
		*/
		function createMcpSessionChip(runtime, options = {}) {
			const store = options.store ?? createMcpSessionStore(runtime);
			return function McpSessionChip(props) {
				const sessionId = props.sessionId;
				const Manager = options.manager;
				const coarse = useCoarsePointer();
				const { state, phase, error, busy, actionError } = useMcpSessionSnapshot(store, sessionId);
				const [open, setOpen] = react.useState(false);
				const [anchor, setAnchor] = react.useState(void 0);
				const [managerOpen, setManagerOpen] = react.useState(false);
				const [float, setFloat] = react.useState(null);
				const floating = float !== null;
				const chipRef = react.useRef(null);
				const popRef = react.useRef(null);
				const dragRef = react.useRef(null);
				const close = react.useCallback((restoreFocus = false) => {
					setOpen(false);
					setAnchor(void 0);
					setFloat(null);
					if (restoreFocus) chipRef.current?.focus();
				}, []);
				react.useEffect(() => {
					if (sessionId === void 0) {
						setOpen(false);
						return;
					}
					setOpen(false);
					setAnchor(void 0);
					setFloat(null);
					setManagerOpen(false);
					store.refresh(sessionId);
				}, [store, sessionId]);
				react.useEffect(() => {
					if (sessionId === void 0) return void 0;
					const onDefaultChanged = () => {
						store.refresh(sessionId);
					};
					window.addEventListener("dsh-mcp-default-changed", onDefaultChanged);
					return () => {
						window.removeEventListener("dsh-mcp-default-changed", onDefaultChanged);
					};
				}, [store, sessionId]);
				react.useEffect(() => {
					if (!open) return void 0;
					const chip = chipRef.current;
					if (chip !== null) setAnchor(computeAnchor(chip, coarse));
					const onPointerDown = (event) => {
						const target = event.target;
						if (target === null) return;
						if (chipRef.current?.contains(target) === true) return;
						if (popRef.current?.contains(target) === true) return;
						close();
					};
					const onKeyDown = (event) => {
						if (event.key === "Escape") {
							close(true);
							return;
						}
						if (anchor?.sheet === true) trapTabKey(event, popRef.current);
					};
					const onReflow = () => {
						const current = chipRef.current;
						if (current !== null) setAnchor(computeAnchor(current, coarse));
					};
					document.addEventListener("pointerdown", onPointerDown, true);
					document.addEventListener("keydown", onKeyDown, true);
					window.addEventListener("resize", onReflow);
					window.addEventListener("scroll", onReflow, true);
					return () => {
						document.removeEventListener("pointerdown", onPointerDown, true);
						document.removeEventListener("keydown", onKeyDown, true);
						window.removeEventListener("resize", onReflow);
						window.removeEventListener("scroll", onReflow, true);
					};
				}, [
					anchor,
					close,
					coarse,
					open
				]);
				react.useEffect(() => {
					if (!floating) return void 0;
					const onKeyDown = (event) => {
						if (event.key !== "Escape") return;
						if (managerOpen) return;
						close(true);
					};
					const onResize = () => {
						if (window.innerWidth < SHEET_MAX_WIDTH) {
							setFloat(null);
							return;
						}
						const size = panelBoxSize(popRef.current);
						const viewport = {
							width: window.innerWidth,
							height: window.innerHeight
						};
						setFloat((current) => current === null ? null : clampFloatPosition(current, size, viewport));
					};
					document.addEventListener("keydown", onKeyDown, true);
					window.addEventListener("resize", onResize);
					return () => {
						document.removeEventListener("keydown", onKeyDown, true);
						window.removeEventListener("resize", onResize);
					};
				}, [
					close,
					floating,
					managerOpen
				]);
				react.useEffect(() => {
					if (open || floating) popRef.current?.focus();
				}, [floating, open]);
				const openPanel = () => {
					setOpen(true);
					if (sessionId !== void 0) store.refresh(sessionId);
				};
				/**
				* Turn the open panel into a floating window at its remembered spot.
				*
				* The anchored panel's rectangle is the first position when this browser
				* has not stored one; later pop-outs reopen where the user left the window.
				*/
				const openFloat = () => {
					const viewport = {
						width: window.innerWidth,
						height: window.innerHeight
					};
					const size = panelBoxSize(popRef.current);
					const rect = popRef.current?.getBoundingClientRect();
					const base = readStoredFloat() ?? {
						left: rect?.left ?? 24,
						top: rect?.top ?? Math.max(8, viewport.height - size.height - 96)
					};
					setOpen(false);
					setAnchor(void 0);
					const position = clampFloatPosition(base, size, viewport);
					setFloat(position);
					storeFloat(position);
					if (sessionId !== void 0) store.refresh(sessionId);
				};
				const onDragDown = (event) => {
					if (float === null || event.button !== 0) return;
					const target = event.target;
					if (target !== null && target.closest("button") !== null) return;
					dragRef.current = {
						x: event.clientX,
						y: event.clientY,
						left: float.left,
						top: float.top,
						last: float
					};
					try {
						event.currentTarget.setPointerCapture?.(event.pointerId);
					} catch {}
				};
				const onDragMove = (event) => {
					const drag = dragRef.current;
					if (drag === null) return;
					const next = clampFloatPosition({
						left: drag.left + (event.clientX - drag.x),
						top: drag.top + (event.clientY - drag.y)
					}, panelBoxSize(popRef.current), {
						width: window.innerWidth,
						height: window.innerHeight
					});
					drag.last = next;
					setFloat(next);
				};
				const onDragUp = (event) => {
					const drag = dragRef.current;
					if (drag === null) return;
					dragRef.current = null;
					storeFloat(drag.last);
					try {
						event.currentTarget.releasePointerCapture?.(event.pointerId);
					} catch {}
				};
				const applyHidden = (hidden, key) => {
					if (sessionId === void 0) return;
					store.setHidden(sessionId, hidden, key);
				};
				const toggle = (server) => {
					if (state === void 0 || busy !== void 0 || !server.enabled) return;
					const hidden = new Set(state.hidden);
					if (hidden.has(server.name)) hidden.delete(server.name);
					else hidden.add(server.name);
					applyHidden([...hidden], server.name);
				};
				if (sessionId === void 0) return null;
				const parts = chipParts(state, phase);
				const hiddenCount = state?.hidden.length ?? 0;
				const chip = react.createElement("button", {
					ref: chipRef,
					type: "button",
					className: "dsm-mcp__chip",
					"data-open": open || floating ? "true" : "false",
					"data-empty": state !== void 0 && state.total === 0 ? "true" : "false",
					"aria-haspopup": "dialog",
					"aria-expanded": open || floating,
					"aria-label": hiddenCount > 0 ? `按会话管理 MCP，本会话已隐藏 ${hiddenCount} 台` : "按会话管理 MCP",
					title: chipTitle(state),
					onClick: () => {
						if (floating) {
							popRef.current?.focus();
							return;
						}
						if (open) close();
						else openPanel();
					}
				}, packageGlyph("dsm-mcp__glyph"), react.createElement("span", { className: "dsm-mcp__label" }, parts.label), parts.count === "" ? null : react.createElement("span", { className: "dsm-mcp__count" }, parts.count), caretGlyph("dsm-mcp__caret", "down"));
				const closeManager = () => {
					setManagerOpen(false);
					if (floating) popRef.current?.focus();
					else chipRef.current?.focus();
				};
				const managerDialog = managerOpen && Manager !== void 0 ? react.createElement(McpManagerDialog, {
					manager: Manager,
					sessionId,
					onClose: closeManager
				}) : null;
				if ((!open || anchor === void 0) && float === null) return managerDialog === null ? chip : react.createElement(react.Fragment, null, chip, managerDialog);
				const sheet = float === null && anchor?.sheet === true;
				const notice = panelNotice({
					state,
					phase,
					error,
					actionError
				});
				const rows = state === void 0 ? null : groupServers(state.servers).map((server) => {
					const on = server.enabled && !server.hidden;
					return react.createElement("button", {
						key: server.name,
						type: "button",
						className: "dsm-mcp__row",
						role: "switch",
						"aria-checked": on,
						"aria-label": `${server.name}：${on ? "本会话可见" : server.hidden ? "本会话已隐藏" : "在 MCP 页已关闭"}`,
						"data-off": server.enabled ? "false" : "true",
						disabled: !server.enabled || busy === server.name,
						onClick: () => toggle(server)
					}, react.createElement("span", {
						className: "dsm-mcp__dot",
						"data-state": server.state,
						"aria-hidden": true
					}), react.createElement("span", { className: "dsm-mcp__text" }, react.createElement("span", { className: "dsm-mcp__name" }, server.name), react.createElement("span", { className: "dsm-mcp__meta" }, serverMeta(server))), react.createElement("span", {
						className: "dsm-mcp__switch",
						"data-on": on ? "true" : "false",
						"aria-hidden": true
					}));
				});
				const body = state !== void 0 ? state.total === 0 ? react.createElement("div", { className: "dsm-mcp__state" }, react.createElement("p", { className: "dsm-mcp__stateTitle" }, "还没有 MCP 服务器"), react.createElement("p", { className: "dsm-mcp__stateBody" }, "这个 profile 一台都没配。去会话标签栏的「MCP」页加一台，回来这里就能按会话开关。")) : react.createElement("div", { className: "dsm-mcp__list" }, rows) : phase === "error" ? react.createElement("div", { className: "dsm-mcp__state" }, react.createElement("p", { className: "dsm-mcp__stateTitle" }, "读取失败"), react.createElement("p", { className: "dsm-mcp__stateBody" }, error === void 0 ? "Host 没有返回 MCP 列表。" : `Host 没有返回 MCP 列表：${error}`), react.createElement("button", {
					type: "button",
					className: "dsm-mcp__primary",
					onClick: () => {
						store.refresh(sessionId);
					}
				}, "重试")) : react.createElement("div", {
					className: "dsm-mcp__skeleton",
					"aria-hidden": true
				}, [
					0,
					1,
					2
				].map((index) => react.createElement("div", {
					key: index,
					className: "dsm-mcp__skeletonRow"
				}, react.createElement("span", { className: "dsm-mcp__skeletonDot" }), react.createElement("span", { className: "dsm-mcp__skeletonBar" }), react.createElement("span", { className: "dsm-mcp__skeletonBar dsm-mcp__skeletonBar--short" }))));
				const canReset = hiddenCount > 0 && busy === void 0;
				const canHideAll = state !== void 0 && state.total > 0 && !everythingHidden(state) && busy === void 0;
				const panel = react.createElement("div", {
					ref: popRef,
					className: "dsm-mcp__pop" + (float === null ? "" : " dsm-mcp__pop--float"),
					role: "dialog",
					"aria-label": "本会话的 MCP",
					"aria-modal": sheet ? "true" : void 0,
					"data-sheet": sheet ? "true" : "false",
					"data-float": float === null ? "false" : "true",
					tabIndex: -1,
					style: float === null ? anchor === void 0 ? void 0 : anchoredPanelStyle(anchor) : {
						left: float.left,
						top: float.top,
						width: FLOAT_WIDTH
					}
				}, react.createElement("div", {
					className: "dsm-mcp__head",
					...floating ? {
						onPointerDown: onDragDown,
						onPointerMove: onDragMove,
						onPointerUp: onDragUp,
						onPointerCancel: onDragUp
					} : {}
				}, react.createElement("div", { className: "dsm-mcp__titleRow" }, react.createElement("div", { className: "dsm-mcp__titleCluster" }, floating ? gripGlyph("dsm-mcp__grip") : null, react.createElement("h2", { className: "dsm-mcp__title" }, "本会话的 MCP")), react.createElement("div", { className: "dsm-mcp__headActions" }, state === void 0 ? null : react.createElement("span", { className: "dsm-mcp__total" }, `共 ${state.total} 台`), float === null && sheet !== true ? react.createElement("button", {
					type: "button",
					className: "dsm-mcp__iconButton",
					"aria-label": "弹出为浮窗",
					title: "浮窗",
					onClick: openFloat
				}, popOutGlyph("dsm-mcp__glyph")) : null, react.createElement("button", {
					type: "button",
					className: "dsm-mcp__iconButton",
					"aria-label": "刷新 MCP 列表",
					title: "刷新",
					onClick: () => {
						store.refresh(sessionId);
					}
				}, refreshGlyph("dsm-mcp__glyph")), sheet || floating ? react.createElement("button", {
					type: "button",
					className: "dsm-mcp__iconButton",
					"aria-label": "关闭",
					title: "关闭",
					onClick: () => close(true)
				}, closeGlyph("dsm-mcp__glyph")) : null)), state === void 0 ? null : react.createElement("div", { className: "dsm-mcp__summary" }, react.createElement("span", {
					className: "dsm-mcp__summaryDot",
					"data-off": state.visible === 0 ? "true" : "false",
					"aria-hidden": true
				}), react.createElement("span", null, summaryText(state)))), notice === void 0 ? null : react.createElement("p", {
					className: `dsm-mcp__notice${notice.kind === "info" ? " dsm-mcp__notice--info" : ""}`,
					role: "status"
				}, notice.text), body, state === void 0 ? null : react.createElement("p", { className: "dsm-mcp__hint" }, "隐藏后，本会话的模型收不到这些服务器的工具；当前这一步里已经发出的调用会被拒绝。"), react.createElement("div", { className: "dsm-mcp__foot" }, react.createElement("div", { className: "dsm-mcp__footActions" }, react.createElement("button", {
					type: "button",
					className: "dsm-mcp__linkButton",
					disabled: !canReset,
					onClick: () => applyHidden([], "all-on")
				}, "全部显示"), react.createElement("button", {
					type: "button",
					className: "dsm-mcp__linkButton",
					disabled: !canHideAll || state === void 0,
					onClick: () => {
						if (state === void 0) return;
						applyHidden(allEnabledNames(state), "all-off");
					}
				}, "全部隐藏")), Manager === void 0 ? react.createElement("span", {
					className: "dsm-mcp__footHint",
					title: "会话标签栏 →「MCP」页管理全部服务器与工具权限"
				}, "在「MCP」页管理", caretGlyph("dsm-mcp__caret", "right")) : react.createElement("button", {
					type: "button",
					className: "dsm-mcp__linkButton dsm-mcp__manageButton",
					title: "打开 MCP 管理页：增删服务器、登录、工具权限",
					onClick: () => {
						if (!floating) close();
						setManagerOpen(true);
					}
				}, "管理 MCP", caretGlyph("dsm-mcp__caret", "right"))));
				return react.createElement(react.Fragment, null, chip, (0, react_dom.createPortal)(react.createElement(react.Fragment, null, sheet ? react.createElement("div", {
					className: "dsm-mcp__scrim",
					onClick: () => close(true),
					"aria-hidden": true
				}) : null, panel), document.body), managerDialog);
			};
		}
		// src/mcp-manager/session-panel-section.ts
		/**
		* 会话面板里的「本会话的 MCP」一节。
		*
		* 内容与输入框芯片的弹层一致，但直接内联画在面板里，不再套一层浮层：
		* 面板处于浮层态时，点面板外的任何东西都会把它关掉，挂在 body 上的弹层
		* 会被当成「外面」。列表行按面板宽度收紧，标题右侧的「共 N 台」由
		* `createMcpSessionPanelCount` 注册到 `conversation.session.panel.section.actions`。
		*
		* 状态来自芯片也订阅的那份共享 store，所以一边切换开关，另一边立刻同步。
		*
		* @module dsh-session-map/mcp-manager/session-panel-section
		*/
		/**
		* 建一个绑定到共享状态的会话面板分节。
		* @param store - 与输入框芯片共用的会话级 MCP 状态。
		* @param options - 管理页组件。
		*/
		function createMcpSessionPanelSection(store, options = {}) {
			const Manager = options.manager;
			return function McpSessionPanelSection({ sessionId }) {
				const snapshot = useMcpSessionSnapshot(store, sessionId);
				const [managerOpen, setManagerOpen] = react.useState(false);
				const manageRef = react.useRef(null);
				react.useEffect(() => {
					if (sessionId === void 0) return;
					store.refresh(sessionId);
				}, [store, sessionId]);
				react.useEffect(() => {
					setManagerOpen(false);
				}, [sessionId]);
				if (sessionId === void 0) return null;
				const { state, phase, error, busy, actionError } = snapshot;
				if (state !== void 0 && state.total === 0) return null;
				const notice = panelNotice({
					state,
					phase,
					error,
					actionError
				});
				const canReset = state !== void 0 && state.hidden.length > 0 && busy === void 0;
				const canHideAll = state !== void 0 && state.total > 0 && !everythingHidden(state) && busy === void 0;
				const toggle = (server) => {
					if (state === void 0 || busy !== void 0 || !server.enabled) return;
					const hidden = new Set(state.hidden);
					if (hidden.has(server.name)) hidden.delete(server.name);
					else hidden.add(server.name);
					store.setHidden(sessionId, [...hidden], server.name);
				};
				const closeManager = () => {
					setManagerOpen(false);
					manageRef.current?.focus();
				};
				const rows = state === void 0 ? null : groupServers(state.servers).map((server) => {
					const on = server.enabled && !server.hidden;
					return react.createElement("button", {
						key: server.name,
						type: "button",
						className: "dsm-mcp__row",
						role: "switch",
						"aria-checked": on,
						"aria-label": `${server.name}：${on ? "本会话可见" : server.hidden ? "本会话已隐藏" : "在 MCP 页已关闭"}`,
						"data-off": server.enabled ? "false" : "true",
						disabled: !server.enabled || busy === server.name,
						onClick: () => toggle(server)
					}, react.createElement("span", {
						className: "dsm-mcp__dot",
						"data-state": server.state,
						"aria-hidden": true
					}), react.createElement("span", { className: "dsm-mcp__text" }, react.createElement("span", { className: "dsm-mcp__name" }, server.name), react.createElement("span", { className: "dsm-mcp__meta" }, serverMeta(server, true))), react.createElement("span", {
						className: "dsm-mcp__switch",
						"data-on": on ? "true" : "false",
						"aria-hidden": true
					}));
				});
				const body = state !== void 0 ? react.createElement("div", { className: "dsm-mcp__list" }, rows) : phase === "error" ? react.createElement("div", { className: "dsm-mcp__state" }, react.createElement("p", { className: "dsm-mcp__stateTitle" }, "读取失败"), react.createElement("p", { className: "dsm-mcp__stateBody" }, error === void 0 ? "Host 没有返回 MCP 列表。" : `Host 没有返回 MCP 列表：${error}`), react.createElement("button", {
					type: "button",
					className: "dsm-mcp__primary",
					onClick: () => {
						store.refresh(sessionId);
					}
				}, "重试")) : react.createElement("div", {
					className: "dsm-mcp__skeleton",
					"aria-hidden": true
				}, [
					0,
					1,
					2
				].map((index) => react.createElement("div", {
					key: index,
					className: "dsm-mcp__skeletonRow"
				}, react.createElement("span", { className: "dsm-mcp__skeletonDot" }), react.createElement("span", { className: "dsm-mcp__skeletonBar" }), react.createElement("span", { className: "dsm-mcp__skeletonBar dsm-mcp__skeletonBar--short" }))));
				const manageFallback = react.createElement("span", {
					className: "dsm-mcp__footHint",
					title: "会话标签栏 →「MCP」页管理全部服务器与工具权限"
				}, "在「MCP」页管理", caretGlyph("dsm-mcp__caret", "right"));
				const manageButton = react.createElement("button", {
					ref: manageRef,
					type: "button",
					className: "dsm-mcp__linkButton dsm-mcp__manageButton",
					title: "打开 MCP 管理页：增删服务器、登录、工具权限",
					onClick: () => {
						setManagerOpen(true);
					}
				}, "管理 MCP", caretGlyph("dsm-mcp__caret", "right"));
				return react.createElement("div", {
					className: "dsm-mcp__psec",
					"data-mcp-panel-section": ""
				}, state === void 0 ? null : react.createElement("div", { className: "dsm-mcp__summary" }, react.createElement("span", {
					className: "dsm-mcp__summaryDot",
					"data-off": state.visible === 0 ? "true" : "false",
					"aria-hidden": true
				}), react.createElement("span", null, summaryText(state))), notice === void 0 ? null : react.createElement("p", {
					className: `dsm-mcp__notice${notice.kind === "info" ? " dsm-mcp__notice--info" : ""}`,
					role: "status"
				}, notice.text), body, state === void 0 ? null : react.createElement("p", { className: "dsm-mcp__hint" }, "隐藏后，本会话的模型收不到这些服务器的工具；当前这一步里已经发出的调用会被拒绝。"), react.createElement("div", { className: "dsm-mcp__psecFoot" }, react.createElement("div", { className: "dsm-mcp__footActions" }, react.createElement("button", {
					type: "button",
					className: "dsm-mcp__linkButton",
					disabled: !canReset,
					onClick: () => {
						store.setHidden(sessionId, [], "all-on");
					}
				}, "全部显示"), react.createElement("button", {
					type: "button",
					className: "dsm-mcp__linkButton",
					disabled: !canHideAll,
					onClick: () => {
						if (state === void 0) return;
						store.setHidden(sessionId, allEnabledNames(state), "all-off");
					}
				}, "全部隐藏")), Manager === void 0 ? manageFallback : manageButton), managerOpen && Manager !== void 0 ? react.createElement(McpManagerDialog, {
					manager: Manager,
					sessionId,
					onClose: closeManager,
					containPointer: true
				}) : null);
			};
		}
		/**
		* 建一个只读的「共 N 台」计数，注册到分节标题右侧。
		* @param store - 与芯片共用的会话级 MCP 状态。
		*/
		function createMcpSessionPanelCount(store) {
			return function McpSessionPanelCount({ sessionId }) {
				const total = useMcpSessionSnapshot(store, sessionId).state?.total;
				if (total === void 0 || total === 0) return null;
				return react.createElement("span", { className: "dsm-mcp__ptotal" }, `共 ${total} 台`);
			};
		}
		// src/mcp-manager/session-allow-strip.ts
		/**
		* Composer strip listing tools allowed for the current Session only.
		*
		* Registered in `conversation.input.dock`, directly above the composer card.
		* It renders nothing while no allowance exists, mirrors the Host's in-memory
		* list, and lets the user revoke one tool. The approval card grants an entry
		* and announces it with `dsh-mcp-session-allow-changed`; the strip also
		* re-reads on policy changes and when the window regains focus or visibility.
		*
		* @module dsh-session-map/mcp-manager/session-allow-strip
		*/
		/** Key identifying one (server, tool) pair. */
		function allowanceKey(server, tool) {
			return `${server}\u0000${tool}`;
		}
		/**
		* Render the allowance panel; empty list renders nothing at all so the
		* composer stack keeps its normal spacing.
		*/
		function SessionAllowsPanel(props) {
			if (props.allowed.length === 0) return null;
			const busy = props.busyKey !== void 0;
			const rows = props.allowed.map((item) => react.createElement("div", {
				key: allowanceKey(item.server, item.tool),
				className: "dsm-mcp__allowsRow"
			}, react.createElement("span", {
				className: "dsm-mcp__allowsServer",
				title: item.server
			}, item.server), react.createElement("span", {
				className: "dsm-mcp__allowsSep",
				"aria-hidden": true
			}), react.createElement("span", {
				className: "dsm-mcp__allowsTool",
				title: item.tool
			}, item.tool), react.createElement("span", { className: "dsm-mcp__allowsSpacer" }), react.createElement("button", {
				type: "button",
				className: "dsm-mcp__allowsRevoke",
				disabled: busy,
				"aria-label": `撤销 ${item.server} 的 ${item.tool} 本会话允许`,
				onClick: () => {
					props.onRevoke(item.server, item.tool);
				}
			}, props.busyKey === allowanceKey(item.server, item.tool) ? "撤销中…" : "撤销")));
			return react.createElement("section", {
				className: "dsm-mcp__allows",
				"aria-label": "本会话内允许的 MCP 工具"
			}, react.createElement("div", { className: "dsm-mcp__allowsHead" }, react.createElement("span", {
				className: "dsm-mcp__allowsDot",
				"aria-hidden": true
			}), react.createElement("span", { className: "dsm-mcp__allowsTitle" }, "本会话内允许"), react.createElement("span", { className: "dsm-mcp__allowsHint" }, "仅当前会话生效，新开会话自动清除"), react.createElement("span", { className: "dsm-mcp__allowsSpacer" }), react.createElement("span", { className: "dsm-mcp__allowsCount" }, `${String(props.allowed.length)} 个工具`)), react.createElement("div", { className: "dsm-mcp__allowsRows" }, rows), props.error === void 0 ? null : react.createElement("div", {
				className: "dsm-mcp__allowsError",
				role: "alert"
			}, props.error));
		}
		/**
		* Build the Session-scoped strip component rendered into the composer dock.
		* @param runtime - Host transport for the allowance list.
		*/
		function createMcpSessionAllowsStrip(runtime) {
			return function McpSessionAllowsStrip(props) {
				const sessionId = props.sessionId;
				const currentSession = react.useRef(sessionId);
				currentSession.current = sessionId;
				const [allowed, setAllowed] = react.useState([]);
				const [busyKey, setBusyKey] = react.useState(void 0);
				const [error, setError] = react.useState(void 0);
				const loadAbort = react.useRef(void 0);
				const revokeAbort = react.useRef(void 0);
				const revoking = react.useRef(false);
				const load = react.useCallback((target) => {
					if (revoking.current) return;
					loadAbort.current?.abort();
					const controller = new AbortController();
					loadAbort.current = controller;
					runtime.loadSessionAllowedTools(target, controller.signal).then((next) => {
						if (controller.signal.aborted) return;
						if (currentSession.current !== target) return;
						setAllowed(next);
					}, () => {});
				}, [runtime]);
				react.useEffect(() => {
					revoking.current = false;
					loadAbort.current?.abort();
					revokeAbort.current?.abort();
					setAllowed([]);
					setBusyKey(void 0);
					setError(void 0);
					if (sessionId === void 0) return void 0;
					load(sessionId);
					return () => {
						loadAbort.current?.abort();
						revokeAbort.current?.abort();
					};
				}, [load, sessionId]);
				react.useEffect(() => {
					const reload = () => {
						const target = currentSession.current;
						if (target === void 0) return;
						load(target);
					};
					const onAllowChanged = (event) => {
						const detail = event.detail;
						const changed = detail !== null && typeof detail === "object" ? detail.sessionId : void 0;
						if (typeof changed === "string" && changed !== currentSession.current) return;
						reload();
					};
					const onPolicyChanged = () => {
						reload();
					};
					const onFocus = () => {
						reload();
					};
					const onVisibility = () => {
						if (typeof document !== "undefined" && document.visibilityState === "visible") reload();
					};
					window.addEventListener("dsh-mcp-session-allow-changed", onAllowChanged);
					window.addEventListener("dsh-mcp-policy-changed", onPolicyChanged);
					window.addEventListener("focus", onFocus);
					document.addEventListener("visibilitychange", onVisibility);
					return () => {
						window.removeEventListener("dsh-mcp-session-allow-changed", onAllowChanged);
						window.removeEventListener("dsh-mcp-policy-changed", onPolicyChanged);
						window.removeEventListener("focus", onFocus);
						document.removeEventListener("visibilitychange", onVisibility);
						loadAbort.current?.abort();
						revokeAbort.current?.abort();
					};
				}, [load]);
				const revoke = react.useCallback((server, tool) => {
					const target = currentSession.current;
					if (target === void 0) return;
					if (revoking.current) return;
					revokeAbort.current?.abort();
					loadAbort.current?.abort();
					const controller = new AbortController();
					revokeAbort.current = controller;
					revoking.current = true;
					setBusyKey(allowanceKey(server, tool));
					setError(void 0);
					runtime.revokeSessionAllowedTool(target, server, tool, controller.signal).then((next) => {
						if (controller.signal.aborted) return;
						if (currentSession.current !== target) return;
						revoking.current = false;
						setAllowed(next);
						setBusyKey(void 0);
					}, (reason) => {
						if (controller.signal.aborted) return;
						if (currentSession.current !== target) return;
						revoking.current = false;
						setBusyKey(void 0);
						setError(errorText$5(reason));
					});
				}, [runtime]);
				if (sessionId === void 0) return null;
				return react.createElement(SessionAllowsPanel, {
					allowed,
					busyKey,
					error,
					onRevoke: revoke
				});
			};
		}
		// src/mcp-manager/session-css.ts
		/**
		* Component-local stylesheet for the composer MCP chip and its popover.
		*
		* Every colour is a Harness theme token, so light and dark themes both work.
		* The popover is portalled to the document body (the docked composer clips
		* fixed overlays), so its `position: fixed` geometry is set inline from the
		* chip's own rect; only the looks live here.
		*
		* @module dsh-session-map/mcp-manager/session-css
		*/
		/**
		* Component-local stylesheet.
		*
		* Visual rules match the rest of the plugin: 1px outer card outline, 0.5px
		* internal dividers, brand colour only for selection and focus.
		*/
		const MCP_SESSION_CSS = `
.dsm-mcp__chip { display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 9px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11.5px; line-height: 1; white-space: nowrap; cursor: pointer; }
.dsm-mcp__chip:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.dsm-mcp__chip:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.dsm-mcp__chip[data-open="true"] { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent); }
.dsm-mcp__chip[data-empty="true"] { opacity: 0.75; }
.dsm-mcp__glyph { flex: none; width: 12px; height: 12px; }
.dsm-mcp__label { font-weight: 600; }
.dsm-mcp__count { color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.dsm-mcp__chip[data-open="true"] .dsm-mcp__count { color: var(--dsw-alias-label-primary); }
.dsm-mcp__caret { flex: none; width: 10px; height: 10px; opacity: 0.7; }

.dsm-mcp__scrim { position: fixed; inset: 0; z-index: 199; background: rgb(0 0 0 / 35%); }
.dsm-mcp__pop { position: fixed; z-index: 200; display: flex; flex-direction: column; width: 352px; max-height: min(70vh, 560px); border: 1px solid var(--dsw-alias-border-l2); border-radius: 16px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-family: inherit; font-size: 13px; line-height: 1.55; box-shadow: 0 12px 32px rgb(0 0 0 / 18%); overflow: hidden; }
.dsm-mcp__pop:focus { outline: none; }
.dsm-mcp__pop[data-sheet="true"] { left: 0 !important; right: 0; bottom: 0 !important; width: 100%; max-height: 78vh; border-radius: 20px 20px 0 0; box-shadow: 0 -10px 30px rgb(0 0 0 / 18%); }
.dsm-mcp__pop[data-sheet="true"]::before { content: ''; display: block; width: 38px; height: 4px; margin: 8px auto 0; border-radius: 999px; background: var(--dsw-alias-border-l4); }
.dsm-mcp__pop[data-sheet="true"] .dsm-mcp__foot { padding-bottom: calc(8px + env(safe-area-inset-bottom)); }
.dsm-mcp__pop--float { max-height: min(76vh, 600px); }
.dsm-mcp__pop--float .dsm-mcp__head { cursor: grab; touch-action: none; user-select: none; }
.dsm-mcp__pop--float .dsm-mcp__head:active { cursor: grabbing; }
.dsm-mcp__pop * { box-sizing: border-box; }

.dsm-mcp__head { display: flex; flex-direction: column; gap: 5px; flex: none; padding: 14px 16px 12px; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.dsm-mcp__titleRow { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.dsm-mcp__titleCluster { display: flex; align-items: center; gap: 6px; min-width: 0; }
.dsm-mcp__title { margin: 0; font-size: 13.5px; font-weight: 600; }
.dsm-mcp__grip { flex: none; width: 14px; height: 14px; color: var(--dsw-alias-label-tertiary); }
.dsm-mcp__headActions { display: flex; align-items: center; gap: 2px; }
.dsm-mcp__iconButton { display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; padding: 0; border: 0; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; }
.dsm-mcp__iconButton:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.dsm-mcp__iconButton:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.dsm-mcp__total { color: var(--dsw-alias-label-secondary); font-size: 11px; white-space: nowrap; }
.dsm-mcp__summary { display: flex; align-items: center; gap: 6px; color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
.dsm-mcp__summaryDot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-success-primary); }
.dsm-mcp__summaryDot[data-off="true"] { background: var(--dsw-alias-border-l4); }

.dsm-mcp__list { display: flex; flex-direction: column; gap: 1px; flex: 1 1 auto; min-height: 0; padding: 6px; overflow: auto; }
.dsm-mcp__row { display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 10px; border: 0; border-radius: 10px; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.dsm-mcp__row:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
.dsm-mcp__row:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -2px; }
.dsm-mcp__row:disabled { cursor: default; }
.dsm-mcp__row[data-off="true"] .dsm-mcp__name { color: var(--dsw-alias-label-secondary); }
.dsm-mcp__dot { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--dsw-alias-border-l4); }
.dsm-mcp__dot[data-state="online"] { background: var(--dsw-alias-state-success-primary); }
.dsm-mcp__dot[data-state="idle"] { background: #d97706; }
.dsm-mcp__dot[data-state="auth"] { background: #d97706; }
.dsm-mcp__dot[data-state="down"] { background: var(--dsw-alias-state-error-primary); }
.dsm-mcp__text { display: flex; flex-direction: column; gap: 1px; flex: 1 1 0%; min-width: 0; }
.dsm-mcp__name { font-size: 13px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsm-mcp__meta { font-size: 11.5px; color: var(--dsw-alias-label-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsm-mcp__switch { position: relative; flex: none; width: 34px; height: 20px; border-radius: 999px; background: var(--dsw-alias-border-l4); transition: background 120ms ease; }
.dsm-mcp__switch::after { content: ''; position: absolute; left: 2px; top: 2px; width: 16px; height: 16px; border-radius: 50%; background: #ffffff; box-shadow: 0 1px 2px rgb(0 0 0 / 25%); transition: left 120ms ease; }
.dsm-mcp__switch[data-on="true"] { background: var(--dsw-alias-brand-primary); }
.dsm-mcp__switch[data-on="true"]::after { left: 16px; }
.dsm-mcp__row[data-off="true"] .dsm-mcp__switch { opacity: 0.45; }

.dsm-mcp__hint { flex: none; padding: 6px 16px 12px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.6; }
.dsm-mcp__notice { flex: none; margin: 0 12px 8px; padding: 7px 10px; border-radius: 8px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); color: var(--dsw-alias-state-error-primary); font-size: 11.5px; line-height: 1.55; }
.dsm-mcp__notice--info { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); }
.dsm-mcp__foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex: none; padding: 8px 14px; border-top: 0.5px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); }
.dsm-mcp__footActions { display: flex; align-items: center; gap: 4px; }
.dsm-mcp__linkButton { padding: 4px 6px; border: 0; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11.5px; cursor: pointer; }
.dsm-mcp__linkButton:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); }
.dsm-mcp__linkButton:disabled { opacity: 0.45; cursor: default; }
.dsm-mcp__linkButton:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.dsm-mcp__footHint { color: var(--dsw-alias-label-secondary); font-size: 11px; white-space: nowrap; }

.dsm-mcp__state { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 26px 22px; text-align: center; }
.dsm-mcp__stateTitle { font-size: 13px; font-weight: 600; }
.dsm-mcp__stateBody { color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.6; }
.dsm-mcp__primary { display: inline-flex; align-items: center; justify-content: center; height: 28px; padding: 0 12px; border: 0; border-radius: 8px; background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); font: inherit; font-size: 11.5px; font-weight: 600; cursor: pointer; }
.dsm-mcp__primary:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.dsm-mcp__skeleton { display: flex; flex-direction: column; gap: 10px; padding: 12px 10px; }
.dsm-mcp__skeletonRow { display: flex; align-items: center; gap: 10px; }
.dsm-mcp__skeletonDot { width: 7px; height: 7px; border-radius: 50%; background: var(--dsw-alias-bg-skeleton, rgb(0 0 0 / 4%)); }
.dsm-mcp__skeletonBar { flex: 1 1 auto; height: 11px; border-radius: 999px; background: var(--dsw-alias-bg-skeleton, rgb(0 0 0 / 4%)); }
.dsm-mcp__skeletonBar--short { flex: none; width: 56px; }

.dsm-mcp__managerScrim { position: fixed; inset: 0; z-index: 299; background: rgb(0 0 0 / 45%); }
.dsm-mcp__manager { position: fixed; inset: 0; z-index: 300; margin: auto; display: flex; flex-direction: column; width: min(920px, calc(100vw - 32px)); height: min(680px, calc(100vh - 48px)); border: 1px solid var(--dsw-alias-border-l2); border-radius: 16px; background: var(--dsw-alias-bg-layer-1); box-shadow: 0 24px 60px rgb(0 0 0 / 28%); overflow: hidden; }
.dsm-mcp__manager:focus { outline: none; }
.dsm-mcp__managerHead { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex: none; padding: 10px 14px; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.dsm-mcp__managerTitle { font-size: 13px; font-weight: 600; }
.dsm-mcp__managerBody { display: flex; flex: 1 1 auto; min-height: 0; overflow: auto; }
.dsm-mcp__managerBody > * { flex: 1 1 auto; min-width: 0; min-height: 0; }
.dsm-mcp__manageButton { display: inline-flex; align-items: center; gap: 2px; }

/* 会话面板里的「本会话的 MCP」一节：面板最窄 280px，沿用弹层的结构但收紧排版。 */
.dsm-mcp__psec { display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 2px 0 0; color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 1.45; }
.dsm-mcp__psec * { box-sizing: border-box; }
.dsm-mcp__psec > .dsm-mcp__summary { padding: 0 6px; font-size: 11.5px; }
.dsm-mcp__psec .dsm-mcp__list { flex: none; min-height: 0; gap: 0; padding: 0; overflow: visible; }
.dsm-mcp__psec .dsm-mcp__row { gap: 8px; padding: 3px 6px; border-radius: 6px; }
.dsm-mcp__psec .dsm-mcp__dot { width: 6px; height: 6px; }
.dsm-mcp__psec .dsm-mcp__name { font-size: 12px; line-height: 1.35; }
.dsm-mcp__psec .dsm-mcp__meta { font-size: 11px; line-height: 1.4; }
.dsm-mcp__psec .dsm-mcp__switch { width: 28px; height: 16px; }
.dsm-mcp__psec .dsm-mcp__switch::after { left: 2px; top: 2px; width: 12px; height: 12px; }
.dsm-mcp__psec .dsm-mcp__switch[data-on="true"]::after { left: 14px; }
.dsm-mcp__psec > .dsm-mcp__notice { margin: 0 6px; padding: 5px 8px; font-size: 11px; line-height: 1.5; }
.dsm-mcp__psec > .dsm-mcp__hint { padding: 0 6px; font-size: 11px; line-height: 1.55; }
.dsm-mcp__psec .dsm-mcp__state { gap: 6px; padding: 10px 6px; }
.dsm-mcp__psec .dsm-mcp__stateTitle { font-size: 12px; }
.dsm-mcp__psec .dsm-mcp__stateBody { font-size: 11px; }
.dsm-mcp__psec .dsm-mcp__skeleton { gap: 8px; padding: 4px 6px; }
.dsm-mcp__psecFoot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; padding: 6px 6px 0; border-top: 0.5px solid var(--dsw-alias-border-l2); }
.dsm-mcp__ptotal { color: var(--dsw-alias-label-tertiary); font-size: 11px; font-variant-numeric: tabular-nums; white-space: nowrap; }

.dsm-mcp__allows { box-sizing: border-box; display: flex; flex-direction: column; width: calc(100% - 32px); max-width: var(--dsh-composer-card-max-width, 912px); margin: 0 auto; overflow: hidden; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg, 12px); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); }
.dsm-mcp__allows * { box-sizing: border-box; }
.dsm-mcp__allowsHead { display: flex; align-items: center; gap: 8px; min-width: 0; padding: 8px 14px; background: var(--dsw-alias-bg-layer-2); border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.dsm-mcp__allowsDot { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-business-primary); }
.dsm-mcp__allowsTitle { flex: none; font-size: 11.5px; font-weight: 600; white-space: nowrap; }
.dsm-mcp__allowsHint { min-width: 0; overflow: hidden; font-size: 11px; color: var(--dsw-alias-label-secondary); text-overflow: ellipsis; white-space: nowrap; }
.dsm-mcp__allowsSpacer { flex: 1 1 0%; }
.dsm-mcp__allowsCount { flex: none; font-size: 11px; color: var(--dsw-alias-label-secondary); white-space: nowrap; font-variant-numeric: tabular-nums; }
.dsm-mcp__allowsRows { display: flex; flex-direction: column; }
.dsm-mcp__allowsRow { display: flex; align-items: center; gap: 8px; min-width: 0; padding: 8px 14px; }
.dsm-mcp__allowsRow + .dsm-mcp__allowsRow { border-top: 0.5px solid var(--dsw-alias-border-l2); }
.dsm-mcp__allowsServer { flex: none; max-width: 45%; overflow: hidden; font-size: 12px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.dsm-mcp__allowsSep { flex: none; width: 3px; height: 3px; border-radius: 50%; background: var(--dsw-alias-border-l4); }
.dsm-mcp__allowsTool { min-width: 0; overflow: hidden; font-family: var(--ds-font-family-code); font-size: 12px; color: var(--dsw-alias-label-primary); text-overflow: ellipsis; white-space: nowrap; }
.dsm-mcp__allowsRevoke { flex: none; height: 26px; padding: 0 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 7px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11px; font-weight: 600; cursor: pointer; white-space: nowrap; }
.dsm-mcp__allowsRevoke:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.dsm-mcp__allowsRevoke:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.dsm-mcp__allowsRevoke:disabled { opacity: 0.55; cursor: default; }
.dsm-mcp__allowsError { padding: 7px 14px; border-top: 0.5px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); color: var(--dsw-alias-state-error-primary); font-size: 11.5px; line-height: 1.5; }

@media (max-width: 720px) {
  .dsm-mcp__manager { inset: 0; margin: 0; width: 100%; height: 100%; border-radius: 0; }
}

@media (max-width: 600px) {
  .dsm-mcp__allowsHint { display: none; }
}

@media (hover: none), (pointer: coarse) {
  .dsm-mcp__chip { height: 30px; padding: 0 10px; }
  .dsm-mcp__row { min-height: 48px; padding: 9px 10px; }
  .dsm-mcp__linkButton { min-height: 36px; padding: 6px 8px; }
  .dsm-mcp__iconButton { width: 32px; height: 32px; }
  .dsm-mcp__psec .dsm-mcp__row { min-height: 40px; padding: 6px 6px; }
  .dsm-mcp__psec .dsm-mcp__linkButton { min-height: 32px; padding: 4px 6px; }
  .dsm-mcp__allowsRow { min-height: 44px; }
  .dsm-mcp__allowsRevoke { height: 32px; padding: 0 12px; }
}
`;
		// src/session-map/sidebar-right.ts
		/**
		* Read one optional service from the global store.
		*
		* The context's declared surface carries none of these prerelease services, so
		* the lookup is typed here instead of imported; `undefined` means nothing is
		* providing the name right now.
		* @param ctx - the plugin's context.
		* @param name - the service name.
		* @returns the service as the caller's local interface, or `undefined`.
		*/
		function lookup$1(ctx, name) {
			return ctx.get(name);
		}
		/**
		* Build the effect body that claims one tab type.
		*
		* A page kept open across a host restart still runs the previous incarnation of
		* this plugin, which already holds the same type. Reusing that one is safe: the
		* bodies are re-registered separately under later priorities, so the new bodies
		* win. A DIFFERENT type holding the kind is a real wiring conflict and still
		* fails loud.
		* @param tabs - the native tab-type registry.
		* @returns a claim function; call it inside an effect to own the registration.
		*/
		function createTypeClaimer(tabs) {
			return (id, kind, title, guideTitle, guideDescription) => {
				return () => {
					const existing = tabs.get(kind);
					if (existing !== void 0) {
						if (existing.id === id) return () => {};
						throw new Error("sidebarRight: kind \"" + kind + "\" is already held by tab type \"" + existing.id + "\"");
					}
					const definition = guideTitle === void 0 ? {
						id,
						kind,
						title
					} : {
						id,
						kind,
						title,
						guide: [{
							id: "open",
							order: 20,
							title: guideTitle,
							description: guideDescription
						}]
					};
					return tabs.register(definition);
				};
			};
		}
		// src/notifications/model.ts
		/**
		* 会话完成通知的纯逻辑：从 DSH 自带的会话状态表里识别「主会话从运行中
		* 变为结束」，生成通知文案，并定义偏好存储用的键与解析规则。
		*
		* 完成事件不直接读 `turn/end`，而是订阅产品的 `uiSession.sessionStatus`：
		* - `running`：主会话是否正在执行；
		* - `completionUnread`：Host 记录的未读完成；正在前台看着该会话时，状态表
		*   本身会把它隐藏，所以这里不用再重复判断页面焦点；
		* - `completionFailed`：这次未读完成是否以错误结束。
		*
		* 这样通知天然沿用产品「正在看着就不提醒」的语义，也不写会话日志。
		* 初始基线、手动标未读和子代理都不会触发通知。
		*
		* @module dsh-session-map/notifications/model
		*/
		/** 浏览器偏好存储键；值只有 `'true'` / `'false'`，默认关闭。 */
		const NOTIFICATIONS_ENABLED_KEY = "dsh.session-map.notifications";
		/**
		* 解析存储中的开关值。
		* @param stored - `localStorage.getItem` 的返回值。
		* @returns 只有明确写过 `'true'` 才算开启，其余一律关闭。
		*/
		function enabledFromStored(stored) {
			return stored === "true";
		}
		/**
		* 会话标题：优先 `displayTitle`，再退回 `title`，都没有时用「会话」。
		* 过长时截断并追加省略号，避免系统通知被撑得难以阅读。
		* @param row - 会话列表行。
		* @returns 通知里使用的标题。
		*/
		function sessionTitle(row) {
			const raw = row?.displayTitle?.trim() || row?.title?.trim() || "";
			const title = raw === "" ? "会话" : raw;
			if (title.length <= 60) return title;
			return `${title.slice(0, 59)}…`;
		}
		/**
		* 一次完成的系统通知文案。
		* @param event - 完成事件。
		* @returns 通知标题与正文。
		*/
		function notificationCopy(event) {
			return event.failed ? {
				title: `执行出错 · ${event.title}`,
				body: "会话执行出错，点击查看。"
			} : {
				title: `任务完成 · ${event.title}`,
				body: "会话执行完成，点击查看。"
			};
		}
		/**
		* 创建完成观察器。
		*
		* 触发条件：同一个会话先被观察到 `running=true`，随后变为非运行；并且
		* 状态表给出 `completionUnread=true`。未读可能在运行结束之后才随读取记录
		* 到达，所以运行结束时未读仍为 false 会先等一小段窗口，窗口内收到未读就
		* 提醒，超时则丢弃——正在前台查看的会话会被状态表保持为已读，不会在稍后
		* 切走时补弹。
		*
		* `completionUnread` 先于 `running=false` 到达时，等运行结束那一步统一触发。
		* 初始快照里已有的运行状态只作为基线，不会触发通知。
		*
		* @param options - 回调、会话行来源与定时器。
		* @returns 观察器。
		*/
		function createCompletionWatcher(options) {
			const pending = /* @__PURE__ */ new Map();
			const previousRunning = /* @__PURE__ */ new Map();
			const pendingMs = options.pendingMs ?? 2e3;
			const setTimer = options.setTimer ?? ((callback, ms) => {
				const timer = setTimeout(callback, ms);
				return () => {
					clearTimeout(timer);
				};
			});
			let disposed = false;
			const clearPending = (sessionId) => {
				const cancel = pending.get(sessionId);
				if (cancel === void 0) return;
				pending.delete(sessionId);
				cancel();
			};
			const fire = (sessionId, status) => {
				clearPending(sessionId);
				const row = options.rows()[sessionId];
				if (row?.origin === "subagent") return;
				options.onComplete({
					sessionId,
					title: sessionTitle(row),
					failed: status.completionFailed
				});
			};
			const waitForUnread = (sessionId) => {
				if (pending.has(sessionId)) return;
				let cancel;
				const timer = setTimer(() => {
					if (cancel !== void 0 && pending.get(sessionId) === cancel) pending.delete(sessionId);
				}, pendingMs);
				cancel = timer;
				pending.set(sessionId, timer);
			};
			const update = (snapshot) => {
				if (disposed) return;
				for (const sessionId of [...previousRunning.keys()]) {
					if (snapshot.has(sessionId)) continue;
					previousRunning.delete(sessionId);
					clearPending(sessionId);
				}
				for (const [sessionId, status] of snapshot) {
					const subagent = options.rows()[sessionId]?.origin === "subagent";
					const wasRunning = previousRunning.get(sessionId) === true;
					const running = status.running === true;
					if (subagent) clearPending(sessionId);
					else if (wasRunning && !running) {
						if (status.completionUnread) fire(sessionId, status);
						else waitForUnread(sessionId);
					} else if (running) clearPending(sessionId);
					else if (pending.has(sessionId) && status.completionUnread) fire(sessionId, status);
					previousRunning.set(sessionId, status.running);
				}
			};
			const dispose = () => {
				if (disposed) return;
				disposed = true;
				for (const cancel of pending.values()) cancel();
				pending.clear();
				previousRunning.clear();
			};
			return {
				update,
				dispose
			};
		}
		// src/notifications/css.ts
		/**
		* Settings → 通知 页的局部样式。颜色全部取自 DSH 主题 token 或 `color-mix`，
		* 明暗主题切换时无需另配色板。前缀 `ntf-`。
		*
		* @module dsh-session-map/notifications/css
		*/
		/** 通知设置页样式表。 */
		const NOTIFICATIONS_CSS = `
.ntf-page { box-sizing: border-box; padding: 2px 0 28px; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.55; font-family: inherit; }
.ntf-page * { box-sizing: border-box; }
.ntf-inner { display: flex; flex-direction: column; gap: 14px; max-width: 760px; }
.ntf-head { display: flex; flex-direction: column; gap: 4px; }
.ntf-title { margin: 0; font-size: 15px; font-weight: 600; line-height: 1.4; }
.ntf-desc { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.ntf-card { display: flex; flex-direction: column; gap: 12px; padding: 14px 16px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.ntf-row { display: flex; align-items: flex-start; gap: 16px; }
.ntf-copy { display: flex; flex-direction: column; gap: 4px; min-width: 0; flex: 1; }
.ntf-label { font-size: 13px; font-weight: 600; cursor: pointer; }
.ntf-hint { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.ntf-toggle { position: relative; flex: none; width: 36px; height: 20px; margin: 1px 0 0; appearance: none; -webkit-appearance: none; border: 0; border-radius: 999px; background: var(--dsw-alias-border-l2); cursor: pointer; transition: background 0.15s ease; }
.ntf-toggle::after { content: ''; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: #fff; box-shadow: 0 1px 2px rgb(0 0 0 / 20%); transition: transform 0.15s ease; }
.ntf-toggle:checked { background: var(--dsw-alias-brand-primary); }
.ntf-toggle:checked::after { transform: translateX(16px); }
.ntf-toggle:disabled { opacity: 0.5; cursor: default; }
.ntf-toggle:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.ntf-statusRow { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; padding-top: 12px; border-top: 0.5px solid var(--dsw-alias-border-l1); }
.ntf-status { display: inline-flex; align-items: center; gap: 6px; min-width: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.ntf-dot { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--dsw-alias-border-l2); }
.ntf-status[data-permission=granted] .ntf-dot { background: var(--dsw-alias-state-success-primary); }
.ntf-status[data-permission=denied] { color: var(--dsw-alias-state-error-primary); }
.ntf-status[data-permission=denied] .ntf-dot { background: var(--dsw-alias-state-error-primary); }
.ntf-status[data-permission=default] .ntf-dot { background: var(--dsw-alias-brand-primary); }
.ntf-busy { color: var(--dsw-alias-label-secondary); font-size: 12px; white-space: nowrap; }
.ntf-btn { flex: none; height: 30px; margin-left: auto; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; cursor: pointer; white-space: nowrap; }
.ntf-btn:hover:not(:disabled) { border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); }
.ntf-btn:disabled { opacity: 0.45; cursor: default; }
.ntf-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.ntf-error { margin: 0; padding: 8px 10px; border-radius: 8px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); color: var(--dsw-alias-state-error-primary); font-size: 12px; }
.ntf-foot { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
`;
		// src/notifications/view.ts
		/**
		* Settings → 通知 的纯展示层。所有输入通过 props 传入，服务端渲染测试可以
		* 直接覆盖各个权限状态；持久化、权限请求与测试通知在 `./settings` 和 `./index`。
		*
		* @module dsh-session-map/notifications/view
		*/
		const h$4 = react.createElement;
		/**
		* 权限状态的中文说明。
		* @param permission - 当前权限状态。
		* @returns 直接显示在设置页上的句子。
		*/
		function permissionText(permission) {
			switch (permission) {
				case "granted": return "已允许通知";
				case "denied": return "已被浏览器拒绝，请在地址栏左侧的站点设置中允许通知后刷新页面";
				case "default": return "尚未授权，打开开关时浏览器会询问";
				case "unsupported": return "当前环境不支持浏览器通知";
			}
		}
		/**
		* 渲染通知设置页。
		* @param props - 权限、开关与回调。
		* @returns 页面元素。
		*/
		function NotificationsPage(props) {
			const blocked = props.permission === "denied" || props.permission === "unsupported";
			const toggleDisabled = props.busy || blocked && !props.enabled;
			const canTest = props.permission === "granted";
			return h$4("div", { className: "ntf-page" }, h$4("style", { key: "style" }, NOTIFICATIONS_CSS), h$4("div", {
				className: "ntf-inner",
				key: "inner"
			}, h$4("header", {
				className: "ntf-head",
				key: "head"
			}, h$4("h1", {
				className: "ntf-title",
				key: "title"
			}, "通知"), h$4("p", {
				className: "ntf-desc",
				key: "desc"
			}, "会话执行完成时，用浏览器通知提醒你；桌面浏览器会以系统通知显示。")), h$4("section", {
				className: "ntf-card",
				key: "card"
			}, h$4("div", {
				className: "ntf-row",
				key: "row"
			}, h$4("div", {
				className: "ntf-copy",
				key: "copy"
			}, h$4("label", {
				className: "ntf-label",
				htmlFor: "dsm-notifications-toggle",
				key: "label"
			}, "会话执行完成时通知我"), h$4("p", {
				className: "ntf-hint",
				key: "hint"
			}, "切到后台、最小化或查看别的会话时提醒；正在看着的会话不弹。需要保持 DSH 页面打开。")), h$4("input", {
				key: "toggle",
				id: "dsm-notifications-toggle",
				className: "ntf-toggle",
				type: "checkbox",
				role: "switch",
				"aria-checked": props.enabled,
				"aria-label": "会话执行完成时通知我",
				checked: props.enabled,
				disabled: toggleDisabled,
				onChange: (event) => {
					props.onToggle(event.target.checked);
				}
			})), h$4("div", {
				className: "ntf-statusRow",
				key: "status"
			}, h$4("span", {
				className: "ntf-status",
				key: "text",
				"data-permission": props.permission
			}, h$4("span", {
				className: "ntf-dot",
				key: "dot"
			}), h$4("span", { key: "label" }, permissionText(props.permission))), props.busy ? h$4("span", {
				className: "ntf-busy",
				key: "busy"
			}, "正在请求权限…") : null, h$4("button", {
				className: "ntf-btn",
				key: "test",
				type: "button",
				disabled: !canTest,
				onClick: props.onTest
			}, "发送测试通知")), props.error === null ? null : h$4("p", {
				className: "ntf-error",
				key: "error",
				role: "alert"
			}, props.error)), h$4("p", {
				className: "ntf-foot",
				key: "foot"
			}, "通知由浏览器或操作系统负责发出；关闭页面后不会再提醒，已授权的权限可随时在浏览器站点设置里收回。")));
		}
		// src/notifications/settings.ts
		/**
		* Settings → 通知 的交互组件：连接浏览器权限与偏好存储，维护请求中的状态
		* 并展示失败原因。纯展示在 `./view`。
		*
		* @module dsh-session-map/notifications/settings
		*/
		/**
		* 构建设置页组件。
		* @param runtime - 浏览器能力。
		* @returns 可注册进 `settings.section` 的组件。
		*/
		function createNotificationsSettings(runtime) {
			return function NotificationsSettings() {
				const [permission, setPermission] = react.useState(() => runtime.permission());
				const [enabled, setEnabled] = react.useState(() => runtime.readEnabled());
				const [busy, setBusy] = react.useState(false);
				const [error, setError] = react.useState(null);
				const alive = react.useRef(true);
				react.useEffect(() => {
					alive.current = true;
					const refresh = () => {
						setPermission(runtime.permission());
					};
					window.addEventListener("focus", refresh);
					document.addEventListener("visibilitychange", refresh);
					return () => {
						alive.current = false;
						window.removeEventListener("focus", refresh);
						document.removeEventListener("visibilitychange", refresh);
					};
				}, [runtime]);
				const toggle = react.useCallback(async (next) => {
					setError(null);
					if (!next) {
						runtime.writeEnabled(false);
						setEnabled(false);
						return;
					}
					const current = runtime.permission();
					setPermission(current);
					if (current === "unsupported") {
						setError("当前环境不支持浏览器通知。");
						return;
					}
					if (current === "denied") {
						setError("浏览器已拒绝通知权限，请在地址栏左侧的站点设置中允许通知，然后刷新页面。");
						return;
					}
					let granted = current;
					if (current === "default") {
						setBusy(true);
						try {
							granted = await runtime.requestPermission();
						} catch (cause) {
							if (!alive.current) return;
							setPermission(runtime.permission());
							setBusy(false);
							setError(`请求通知权限失败：${errorText$5(cause)}`);
							return;
						}
						if (!alive.current) return;
						setPermission(granted);
						setBusy(false);
					}
					if (granted !== "granted") {
						setError(granted === "denied" ? "浏览器已拒绝通知权限，请在地址栏左侧的站点设置中允许通知。" : "还没有获得通知权限；需要允许通知才能开启。");
						return;
					}
					runtime.writeEnabled(true);
					setEnabled(true);
				}, [runtime]);
				const sendTest = react.useCallback(() => {
					setError(null);
					try {
						runtime.test();
					} catch (cause) {
						setError(errorText$5(cause));
					}
				}, [runtime]);
				return react.createElement(NotificationsPage, {
					permission,
					enabled,
					busy,
					error,
					onToggle: (next) => {
						toggle(next);
					},
					onTest: sendTest
				});
			};
		}
		// src/notifications/index.ts
		const SETTINGS_SLOT = "settings.section";
		const SETTINGS_ENTRY_ID = "notifications";
		const SETTINGS_ORDER = 50;
		const SETTINGS_LABEL = "通知";
		/** 当前环境里的浏览器 Notification 构造函数。 */
		function browserNotification() {
			const candidate = globalThis.Notification;
			return typeof candidate === "function" ? candidate : void 0;
		}
		/** 当前页面的 localStorage，被禁用时返回 undefined。 */
		function browserStorage() {
			try {
				return typeof localStorage === "undefined" ? void 0 : localStorage;
			} catch {
				return;
			}
		}
		/**
		* 汇总浏览器通知权限；没有 Notification API 时单独返回 `unsupported`。
		* @param ctor - 通知构造函数，默认取当前全局。
		* @returns 权限状态。
		*/
		function permissionOf(ctor = browserNotification()) {
			if (ctor === void 0) return "unsupported";
			const permission = ctor.permission;
			return permission === "granted" || permission === "denied" ? permission : "default";
		}
		/**
		* 请求一次通知权限。已经授权或拒绝过时直接返回当前状态，不重复弹窗。
		* @param ctor - 通知构造函数，默认取当前全局。
		* @returns 请求后的权限状态；浏览器抛出错误时 Promise 拒绝。
		*/
		function requestPermissionOf(ctor = browserNotification()) {
			if (ctor === void 0) return Promise.resolve("unsupported");
			const current = permissionOf(ctor);
			if (current !== "default") return Promise.resolve(current);
			return Promise.resolve(ctor.requestPermission()).then((result) => {
				if (result === "granted" || result === "denied" || result === "default") return result;
				return permissionOf(ctor);
			});
		}
		/**
		* 读取本浏览器的完成通知开关，默认关闭。
		* @param storage - 偏好存储，默认 localStorage。
		* @returns 是否开启。
		*/
		function readNotificationEnabled(storage = browserStorage()) {
			if (storage === void 0) return false;
			try {
				return enabledFromStored(storage.getItem(NOTIFICATIONS_ENABLED_KEY));
			} catch {
				return false;
			}
		}
		/**
		* 保存本浏览器的完成通知开关；存储不可写时静默保持原值。
		* @param enabled - 新的开关值。
		* @param storage - 偏好存储，默认 localStorage。
		*/
		function writeNotificationEnabled(enabled, storage = browserStorage()) {
			if (storage === void 0) return;
			try {
				storage.setItem(NOTIFICATIONS_ENABLED_KEY, enabled ? "true" : "false");
			} catch {}
		}
		/**
		* 聚焦当前窗口。浏览器或 Electron 可能拒绝脚本聚焦，忽略即可。
		* @param focus - 测试注入的聚焦动作。
		*/
		function focusWindow(focus) {
			try {
				if (focus !== void 0) focus();
				else if (typeof window !== "undefined") window.focus();
			} catch {}
		}
		/**
		* 在开关开启且权限已允许时，为一次会话完成创建系统通知。
		* @param event - 会话完成事件。
		* @param deps - 打开会话与可替换的浏览器能力。
		* @returns 是否创建了通知；关闭、未授权或构造函数失败时为 false。
		*/
		function showCompletionNotification(event, deps) {
			if (!readNotificationEnabled(deps.storage)) return false;
			const ctor = deps.ctor ?? browserNotification();
			if (ctor === void 0 || ctor.permission !== "granted") return false;
			const copy = notificationCopy(event);
			try {
				const notification = new ctor(copy.title, {
					body: copy.body,
					tag: `dsh-session-complete-${event.sessionId}`
				});
				notification.onclick = () => {
					focusWindow(deps.focusWindow);
					try {
						deps.openSession(event.sessionId);
					} finally {
						notification.close();
					}
				};
				return true;
			} catch (cause) {
				console.warn("[dsh-session-map] 浏览器通知发送失败", cause);
				return false;
			}
		}
		/**
		* 发一条测试通知（不受完成通知开关影响，但要求已授权）。
		* @param ctor - 通知构造函数，默认取当前全局。
		* @param focus - 点击时聚焦窗口的动作。
		* @throws 环境不支持、尚未授权或构造函数失败时抛出可显示的说明。
		*/
		function showTestNotification(ctor = browserNotification(), focus) {
			if (ctor === void 0) throw new Error("当前环境不支持浏览器通知。");
			if (ctor.permission !== "granted") throw new Error("浏览器尚未允许通知，请先打开通知开关并允许权限。");
			try {
				const notification = new ctor("DSH 通知测试", {
					body: "开启后，会话执行完成时会在这里提醒你。",
					tag: "dsh-session-map-notification-test"
				});
				notification.onclick = () => {
					focusWindow(focus);
					notification.close();
				};
			} catch (cause) {
				throw new Error(`发送测试通知失败：${errorText$5(cause)}`);
			}
		}
		/** 设置页使用的浏览器能力实现。 */
		function createSettingsRuntime() {
			return {
				permission: () => permissionOf(),
				requestPermission: () => requestPermissionOf(),
				readEnabled: () => readNotificationEnabled(),
				writeEnabled: (enabled) => {
					writeNotificationEnabled(enabled);
				},
				test: () => {
					showTestNotification();
				}
			};
		}
		/** 从宿主组合里按需找一个服务。 */
		function openSessionFrom(ctx, sessionId) {
			const workspace = lookup$1(ctx, "uiWorkspace");
			if (workspace !== void 0 && typeof workspace.openSession === "function") {
				workspace.openSession(sessionId);
				return;
			}
			const sessions = lookup$1(ctx, "sessions");
			if (sessions !== void 0 && typeof sessions.open === "function") sessions.open(sessionId);
		}
		/**
		* 安装通知设置页与完成监听。
		* @param ctx - 浏览器根上下文。
		*/
		function installNotifications(ctx) {
			const slots = lookup$1(ctx, "slots");
			if (slots === void 0) return;
			const NotificationsSettings = createNotificationsSettings(createSettingsRuntime());
			ctx.effect(() => slots.inject(SETTINGS_SLOT, () => slots.register({
				name: SETTINGS_SLOT,
				id: SETTINGS_ENTRY_ID,
				order: SETTINGS_ORDER,
				label: SETTINGS_LABEL
			}, NotificationsSettings)), "notifications: settings section");
			ctx.inject([
				"sessions",
				"uiSession",
				"uiSession:sessionStatus"
			], (scope) => {
				const sessions = lookup$1(scope, "sessions");
				const statusTable = lookup$1(scope, "uiSession:sessionStatus");
				if (sessions === void 0 || statusTable === void 0) return;
				const watcher = createCompletionWatcher({
					rows: () => sessions.list.getSnapshot().byId,
					onComplete: (event) => {
						showCompletionNotification(event, { openSession: (sessionId) => {
							openSessionFrom(scope, sessionId);
						} });
					}
				});
				scope.effect(() => {
					const unsubscribe = statusTable.subscribe(() => {
						watcher.update(statusTable.getSnapshot());
					});
					watcher.update(statusTable.getSnapshot());
					return () => {
						unsubscribe();
						watcher.dispose();
					};
				}, "notifications: session completion watcher");
			});
		}
		// src/fork-default-model/css.ts
		/**
		* Settings →「子智能体分叉」页的局部样式。颜色使用 DSH 主题 token，
		* 明暗主题切换无需另配色板。前缀 `fdm-`。
		*
		* @module dsh-session-map/fork-default-model/css
		*/
		/** 设置页样式表。 */
		const FORK_DEFAULT_MODEL_CSS = `
.fdm-page { box-sizing: border-box; padding: 2px 0 28px; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.55; font-family: inherit; }
.fdm-page * { box-sizing: border-box; }
.fdm-inner { display: flex; flex-direction: column; gap: 14px; max-width: 760px; }
.fdm-head { display: flex; flex-direction: column; gap: 4px; }
.fdm-title { margin: 0; font-size: 15px; font-weight: 600; line-height: 1.4; }
.fdm-desc { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.fdm-card { display: flex; flex-direction: column; gap: 12px; padding: 14px 16px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.fdm-field { display: flex; flex-direction: column; gap: 6px; }
.fdm-label { font-size: 13px; font-weight: 600; }
.fdm-select { width: 100%; min-height: 34px; padding: 5px 30px 5px 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; }
.fdm-select:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.fdm-select:disabled { opacity: 0.6; cursor: progress; }
.fdm-hint { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.fdm-statusRow { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; padding-top: 10px; border-top: 0.5px solid var(--dsw-alias-border-l1); min-height: 30px; }
.fdm-status { color: var(--dsw-alias-label-secondary); font-size: 12px; }
.fdm-status[data-kind="saved"] { color: var(--dsw-alias-state-success-primary); }
.fdm-status[data-kind="error"] { color: var(--dsw-alias-state-error-primary); }
.fdm-btn { flex: none; height: 30px; margin-left: auto; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; cursor: pointer; white-space: nowrap; }
.fdm-btn:hover:not(:disabled) { border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); }
.fdm-btn:disabled { opacity: 0.45; cursor: default; }
.fdm-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.fdm-error { margin: 0; padding: 8px 10px; border-radius: 8px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); color: var(--dsw-alias-state-error-primary); font-size: 12px; white-space: pre-wrap; }
.fdm-foot { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
`;
		// src/fork-default-model/model.ts
		/**
		* 验证并规范化一个 fork 默认模型值。
		* @param value - 用户输入或文件内容。
		* @param label - 错误信息中使用的字段名。
		* @returns 规范化后的模型；`null` 表示跟随内置子智能体默认模型。
		*/
		function parseForkModel(value, label = "fork default model") {
			if (value === null) return null;
			if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error(`${label} must be null or an object with provider and model`);
			const { provider, model } = value;
			if (typeof provider !== "string" || provider.trim() === "" || typeof model !== "string" || model.trim() === "") throw new Error(`${label} needs non-empty provider and model strings`);
			return {
				provider: provider.trim(),
				model: model.trim()
			};
		}
		/**
		* 生成可用于 DOM 选项值的稳定键。
		* @param model - fork 默认模型。
		* @returns 由提供商与模型组成的键。
		*/
		function forkModelKey(model) {
			return JSON.stringify([model.provider, model.model]);
		}
		// src/fork-default-model/client.ts
		/** 设置路由族，与 Host 的 `route.ts` 一致。 */
		const ROUTE$3 = "/plugin-fork-default-model";
		function errorText$4(error) {
			return error instanceof Error ? error.message : String(error);
		}
		/** 把模型目录整理成下拉框分组；已保存但不在目录中的模型仍保留可选项。 */
		function buildForkModelChoices(groups, saved) {
			const result = [];
			let savedListed = saved === null;
			for (const group of groups) {
				if (typeof group.id !== "string" || group.id === "") continue;
				const models = Array.isArray(group.models) ? group.models : [];
				const choices = [];
				for (const model of models) {
					if (typeof model.id !== "string" || model.id === "") continue;
					if (saved !== null && saved.provider === group.id && saved.model === model.id) savedListed = true;
					const name = typeof model.name === "string" && model.name !== "" ? model.name : model.id;
					choices.push({
						provider: group.id,
						model: model.id,
						label: name
					});
				}
				if (choices.length === 0) continue;
				result.push({
					id: group.id,
					label: typeof group.name === "string" && group.name !== "" ? group.name : group.id,
					choices
				});
			}
			if (!savedListed && saved !== null) result.unshift({
				id: "__saved__",
				label: "已保存但当前不可用",
				choices: [{
					provider: saved.provider,
					model: saved.model,
					label: `${saved.provider} / ${saved.model}`
				}]
			});
			return result;
		}
		function findChoiceByKey(groups, key) {
			for (const group of groups) for (const choice of group.choices) if (forkModelKey(choice) === key) return {
				provider: choice.provider,
				model: choice.model
			};
		}
		function parseEnvelopeModel(body) {
			if (typeof body !== "object" || body === null || Array.isArray(body)) throw new Error("Host 返回了无法识别的设置响应");
			const envelope = body;
			if (envelope.ok !== true) {
				const message = typeof envelope.error?.message === "string" && envelope.error.message !== "" ? envelope.error.message : "保存子智能体分叉默认模型失败";
				throw new Error(message);
			}
			return parseForkModel(envelope.model ?? null, "Host 返回的子智能体分叉默认模型");
		}
		async function requestModel(path, init) {
			const response = await fetch(new URL(path, document.baseURI), {
				cache: "no-store",
				...init
			});
			const text = await response.text();
			let body;
			try {
				body = text === "" ? void 0 : JSON.parse(text);
			} catch {
				throw new Error(`Host 返回了无法解析的响应（HTTP ${response.status}）`);
			}
			if (!response.ok) {
				const message = typeof body?.error?.message === "string" ? body.error.message : `请求失败（HTTP ${response.status}）`;
				throw new Error(message);
			}
			return parseEnvelopeModel(body);
		}
		async function loadCatalogFrom(models) {
			const result = await models.catalog();
			if (!result.ok) throw new Error(result.error.message ?? result.error.code ?? "读取模型目录失败");
			return Array.isArray(result.value.groups) ? result.value.groups : [];
		}
		/** 用 Host 路由和产品模型目录构建页面运行时。 */
		function createForkDefaultModelSettingsRuntime(models) {
			return {
				loadModel: async () => await requestModel(`${ROUTE$3}/state`),
				saveModel: async (model) => await requestModel(`${ROUTE$3}/model`, {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: JSON.stringify({ model })
				}),
				loadCatalog: async () => await loadCatalogFrom(models)
			};
		}
		/** 设置页纯展示组件；状态和网络动作在 `createForkDefaultModelSettings`。 */
		function ForkDefaultModelPage(props) {
			const selectedKey = props.value === null ? "" : forkModelKey(props.value);
			const blocked = props.loading || props.saving || props.error !== null && props.groups.length === 0;
			const status = props.error !== null ? "" : props.saving ? "正在保存…" : props.loading ? "正在读取…" : props.notice ?? "";
			return react.createElement("div", { className: "fdm-page" }, react.createElement("div", { className: "fdm-inner" }, react.createElement("header", {
				className: "fdm-head",
				key: "head"
			}, react.createElement("h1", { className: "fdm-title" }, "子智能体分叉"), react.createElement("p", { className: "fdm-desc" }, "为 subagent_fork 单独指定默认模型；未指定时跟随 DSH 内置的「子智能体默认模型」。")), react.createElement("section", {
				className: "fdm-card",
				key: "card"
			}, react.createElement("div", {
				className: "fdm-field",
				key: "field"
			}, react.createElement("label", {
				className: "fdm-label",
				htmlFor: "dsm-fork-default-model"
			}, "子智能体分叉默认模型"), react.createElement("select", {
				id: "dsm-fork-default-model",
				className: "fdm-select",
				value: selectedKey,
				disabled: blocked,
				"aria-describedby": "dsm-fork-default-hint",
				onChange: (event) => {
					const key = event.target.value;
					if (key === "") {
						props.onSelect(null);
						return;
					}
					const next = findChoiceByKey(props.groups, key);
					if (next !== void 0) props.onSelect(next);
				}
			}, react.createElement("option", { value: "" }, "跟随内置「子智能体默认模型」"), props.groups.map((group) => react.createElement("optgroup", {
				key: group.id,
				label: group.label
			}, group.choices.map((choice) => react.createElement("option", {
				key: forkModelKey(choice),
				value: forkModelKey(choice)
			}, choice.label))))), react.createElement("p", {
				className: "fdm-hint",
				id: "dsm-fork-default-hint"
			}, props.loading ? "正在读取模型列表…" : "选择具体模型后，subagent_fork 的默认调用使用它；subagent 仍使用内置「子智能体默认模型」。")), react.createElement("div", {
				className: "fdm-statusRow",
				key: "status"
			}, react.createElement("span", {
				className: "fdm-status",
				role: "status",
				"aria-live": "polite"
			}, status), react.createElement("button", {
				type: "button",
				className: "fdm-btn",
				disabled: props.saving || props.loading,
				onClick: props.onRetry
			}, props.error !== null ? "重新读取" : "刷新模型列表")), props.error === null ? null : react.createElement("p", {
				className: "fdm-error",
				role: "alert",
				key: "error"
			}, props.error)), react.createElement("p", {
				className: "fdm-foot",
				key: "foot"
			}, "修改后新建任务生效；已有会话保留启动时的预设版本。使用与父会话不同的模型时，fork 继承的历史需要重新计算 KV 缓存。")));
		}
		const INITIAL$1 = {
			loading: true,
			saving: false,
			error: null,
			notice: null,
			catalog: [],
			groups: [],
			model: null
		};
		/**
		* 构造带网络状态与保存动作的设置页组件。
		* @param runtime - 读取/保存模型和读取目录的运行时。
		* @returns 可注册进 `settings.section` 的 React 组件。
		*/
		function createForkDefaultModelSettings(runtime) {
			return function ForkDefaultModelSettings() {
				const [state, setState] = react.useState(INITIAL$1);
				const [reload, setReload] = react.useState(0);
				const alive = react.useRef(true);
				react.useEffect(() => {
					alive.current = true;
					return () => {
						alive.current = false;
					};
				}, []);
				react.useEffect(() => {
					let cancelled = false;
					setState((prev) => ({
						...prev,
						loading: true,
						error: null,
						notice: null
					}));
					Promise.all([runtime.loadModel(), runtime.loadCatalog()]).then(([model, catalog]) => {
						if (cancelled || !alive.current) return;
						setState({
							loading: false,
							saving: false,
							error: null,
							notice: null,
							catalog,
							groups: buildForkModelChoices(catalog, model),
							model
						});
					}).catch((error) => {
						if (cancelled || !alive.current) return;
						setState((prev) => ({
							...prev,
							loading: false,
							error: errorText$4(error)
						}));
					});
					return () => {
						cancelled = true;
					};
				}, [runtime, reload]);
				const save = react.useCallback((next) => {
					const previous = state.model;
					setState((prev) => ({
						...prev,
						saving: true,
						error: null,
						notice: null
					}));
					runtime.saveModel(next).then((saved) => {
						if (!alive.current) return;
						setState((prev) => ({
							...prev,
							saving: false,
							model: saved,
							groups: buildForkModelChoices(prev.catalog, saved),
							notice: "已保存"
						}));
					}).catch((error) => {
						if (!alive.current) return;
						setState((prev) => ({
							...prev,
							saving: false,
							model: previous,
							error: errorText$4(error),
							notice: null
						}));
					});
				}, [runtime, state.model]);
				return react.createElement(ForkDefaultModelPage, {
					loading: state.loading,
					saving: state.saving,
					error: state.error,
					notice: state.notice,
					groups: state.groups,
					value: state.model,
					onSelect: save,
					onRetry: () => {
						setReload((value) => value + 1);
					}
				});
			};
		}
		/**
		* 在浏览器侧注册 Settings →「子智能体分叉」页。
		* @param ctx - 浏览器根上下文。
		*/
		function installForkDefaultModelSettings(ctx) {
			if (lookup$1(ctx, "slots") === void 0) return;
			ctx.effect(() => {
				const element = document.createElement("style");
				element.textContent = FORK_DEFAULT_MODEL_CSS;
				document.head.appendChild(element);
				return () => {
					element.remove();
				};
			}, "fork-default-model: stylesheet");
			ctx.inject([
				"slots",
				"remote",
				"remote:models"
			], (scope) => {
				const scopedSlots = lookup$1(scope, "slots");
				const models = lookup$1(scope, "remote:models");
				if (scopedSlots === void 0 || models === void 0) return;
				const Page = createForkDefaultModelSettings(createForkDefaultModelSettingsRuntime(models));
				scope.effect(() => scopedSlots.inject("settings.section", () => scopedSlots.register({
					name: "settings.section",
					id: "fork-default-model",
					order: 55,
					label: "子智能体分叉"
				}, Page)), "fork-default-model: settings section");
			});
		}
		// src/btw/glyph.ts
		/**
		* The one glyph the `btw` feature draws in two places: the composer action and
		* the Session row mark.
		*
		* A speech bubble with three dots — the affordance is "ask a side question";
		* forking at the current progress is only how it is implemented. The product
		* ships no icon library, so the shape is inline; it inherits `currentColor` so
		* both seats theme themselves.
		*
		* @module dsh-session-map/btw/glyph
		*/
		/**
		* Build the bubble glyph at one CSS class and pixel size.
		* @param className - the CSS class to tag the `<svg>` with.
		* @param size - square edge length in px.
		* @returns the immutable SVG element.
		*/
		function createBtwGlyph(className, size) {
			return react.createElement("svg", {
				className,
				width: size,
				height: size,
				viewBox: "0 0 13 13",
				fill: "none",
				"aria-hidden": "true",
				focusable: "false"
			}, react.createElement("path", {
				d: "M2.6 2.4h7.8a1.1 1.1 0 0 1 1.1 1.1v3.9a1.1 1.1 0 0 1-1.1 1.1H6.3L4 10.9V8.5H2.6a1.1 1.1 0 0 1-1.1-1.1V3.5a1.1 1.1 0 0 1 1.1-1.1Z",
				stroke: "currentColor",
				strokeWidth: 1.2,
				strokeLinejoin: "round"
			}), react.createElement("circle", {
				cx: 4.2,
				cy: 5.9,
				r: .6,
				fill: "currentColor"
			}), react.createElement("circle", {
				cx: 6.5,
				cy: 5.9,
				r: .6,
				fill: "currentColor"
			}), react.createElement("circle", {
				cx: 8.8,
				cy: 5.9,
				r: .6,
				fill: "currentColor"
			}));
		}
		// src/btw/button.ts
		/**
		* Composer 里的 `BTW` 按钮：只在会话**正在跑一个回合**时出现，点一下就是
		* "从当前进度分叉出一个只读会话，并切过去"。
		*
		* 它是一个 list-slot 的普通条目（`conversation.input.left`），拿到的是产品注入的
		* 标准 props：`sessionId` 与 `useSession` 选择器。运行状态不是 props 直接给的，
		* 必须从 `useSession(state => state.running)` 读——这也是产品自己的输入栏做法。
		*
		* 失败时不弹任何东西（这里没有卡片）：按钮短暂变成错误态，`title` 里写着原因，
		* 同时 `console.warn` 留一条记录。成功时主视图已切到新会话，本组件随之卸载。
		*
		* 触屏上没有悬停，`title` 看不到：错误态下点按钮先展开一个小浮层，里面是原因和
		* 重试按钮，桌面仍然点一下直接重试。
		*
		* @module dsh-session-map/btw/button
		*/
		/** 错误态持续多久后回到常态。 */
		const ERROR_VISIBLE_MS = 8e3;
		/** 常态下的提示文案。 */
		const IDLE_TITLE = "btw：从当前进度分叉出一个只读会话并切过去";
		/** 旁注图形：一个带三个点的对话气泡，按钮与侧栏行标记共用。 */
		const BTW_GLYPH = createBtwGlyph("dsm-btw__glyph", 13);
		/** 触屏错误浮层：原因与重试。单独导出，便于在没有点击的静态测试里渲染。 */
		function BtwErrorNote(props) {
			return react.createElement("div", {
				className: "dsm-btw__note",
				role: "alert"
			}, react.createElement("div", { className: "dsm-btw__noteText" }, props.message), react.createElement("button", {
				type: "button",
				className: "dsm-btw__noteBtn",
				onClick: props.onRetry
			}, "重试"));
		}
		/**
		* 造一个绑定到具体 runtime 的按钮组件。
		* @param runtime - 分叉动作。
		* @returns 可注册进 `conversation.input.left` 的组件。
		*/
		function createBtwButton(runtime) {
			function BtwButton(props) {
				const running = props.useSession === void 0 ? false : props.useSession((state) => state.running === true);
				const [phase, setPhase] = react.useState("idle");
				const [message, setMessage] = react.useState(void 0);
				const pending = react.useRef(false);
				const coarse = useCoarsePointer();
				const [noteOpen, setNoteOpen] = react.useState(false);
				const wrapRef = react.useRef(null);
				react.useEffect(() => {
					if (phase !== "error") {
						setNoteOpen(false);
						return;
					}
					const timer = window.setTimeout(() => {
						setPhase("idle");
						setMessage(void 0);
					}, ERROR_VISIBLE_MS);
					return () => {
						window.clearTimeout(timer);
					};
				}, [phase]);
				react.useEffect(() => {
					if (!noteOpen) return void 0;
					const onDown = (event) => {
						const wrap = wrapRef.current;
						if (wrap !== null && event.target instanceof Node && wrap.contains(event.target)) return;
						setNoteOpen(false);
					};
					document.addEventListener("pointerdown", onDown, true);
					return () => {
						document.removeEventListener("pointerdown", onDown, true);
					};
				}, [noteOpen]);
				const sessionId = props.sessionId;
				if (running !== true || sessionId === void 0) return null;
				const working = phase === "working";
				const activate = () => {
					if (working || pending.current) return;
					pending.current = true;
					setPhase("working");
					setMessage(void 0);
					setNoteOpen(false);
					runtime.forkHere(sessionId).then((result) => {
						pending.current = false;
						if (result.ok) {
							setPhase("idle");
							return;
						}
						setPhase("error");
						setMessage(result.message);
						console.warn(`[btw] ${result.message}`);
					}, (error) => {
						pending.current = false;
						const text = error instanceof Error ? error.message : String(error);
						setPhase("error");
						setMessage(text);
						console.warn(`[btw] ${text}`);
					});
				};
				const onClick = () => {
					if (phase === "error" && coarse) {
						setNoteOpen(true);
						return;
					}
					activate();
				};
				return react.createElement("span", {
					className: "dsm-btw__wrap",
					ref: wrapRef
				}, react.createElement("button", {
					type: "button",
					className: phase === "error" ? "dsm-btw dsm-btw--error" : "dsm-btw",
					title: message ?? IDLE_TITLE,
					"aria-label": IDLE_TITLE,
					"aria-expanded": noteOpen ? "true" : void 0,
					disabled: working,
					onClick
				}, BTW_GLYPH, react.createElement("span", { className: "dsm-btw__label" }, working ? "…" : "BTW")), noteOpen && message !== void 0 ? react.createElement(BtwErrorNote, {
					message,
					onRetry: activate
				}) : null);
			}
			return BtwButton;
		}
		// src/btw/css.ts
		/**
		* The `BTW` button's stylesheet.
		*
		* The product has no `styles` service outside the dynamic runtime, so the sheet
		* travels as a string the plugin body injects once per fiber — the same pattern
		* the Session views use. Colors are theme tokens only, so light and dark follow
		* the app.
		*
		* It is drawn as a **native text action**, not a pill: the composer tool row is
		* a set of quiet icon+text controls (permission, model, branch), so a filled
		* capsule reads as a foreign widget. The affordance comes from the one thing
		* the row otherwise reserves for nothing — the brand color on the label and the
		* speech-bubble glyph — plus a soft hover fill in the same shape native
		* controls use. The button only exists while a turn runs, so it also fades in
		* when it appears rather than popping.
		*
		* @module dsh-session-map/btw/css
		*/
		/** The one stylesheet the `btw` feature injects. */
		const BTW_CSS = `
/* 按钮与错误浮层的共同锚点。 */
.dsm-btw__wrap { position: relative; display: inline-flex; align-items: center; flex: 0 0 auto; }
.dsm-btw {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: 0 0 auto;
  height: 24px;
  padding: 0 7px;
  border: 0.5px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-brand-primary);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.2px;
  line-height: 1;
  cursor: pointer;
  user-select: none;
  transition: background 120ms ease, border-color 120ms ease;
  animation: dsm-btw-appear 160ms ease-out;
}
.dsm-btw__glyph { width: 13px; height: 13px; flex: 0 0 auto; display: block; }
.dsm-btw:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 26%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent);
}
.dsm-btw:active:not(:disabled) { transform: translateY(0.5px); }
.dsm-btw:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.dsm-btw:disabled { opacity: 0.55; cursor: default; animation: none; }
.dsm-btw--error { color: var(--dsw-alias-state-error-primary); }
.dsm-btw--error:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 26%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent);
}

@keyframes dsm-btw-appear {
  from { opacity: 0; transform: translateY(1px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (prefers-reduced-motion: reduce) {
  .dsm-btw { animation: none; transition: none; }
}

/* The Session row mark: the product's 16px leading cell before the row title.
   It paints in the brand color so a btw fork is identifiable in the sidebar at
   a glance, and it inherits the row's own idle state — a louder row state
   replaces the whole cell with its status dot. */
.dsm-btw-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  flex: 0 0 auto;
  color: var(--dsw-alias-brand-primary);
}
.dsm-btw-mark__glyph { width: 12px; height: 12px; display: block; }

/* 触屏上的失败原因：浮层放在按钮上方，里面是原因与重试。 */
.dsm-btw__note {
  position: absolute;
  bottom: calc(100% + 8px);
  left: 0;
  z-index: 8;
  display: flex;
  flex-direction: column;
  gap: 8px;
  box-sizing: border-box;
  min-width: 208px;
  max-width: 300px;
  padding: 10px 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 10px;
  background: var(--dsw-alias-bg-overlay);
  box-shadow: 0 6px 20px rgb(0 0 0 / 22%);
  font-size: 12px;
  line-height: 1.5;
  color: var(--dsw-alias-label-primary);
  white-space: normal;
}
.dsm-btw__noteText { color: var(--dsw-alias-state-error-primary); overflow-wrap: anywhere; }
.dsm-btw__noteBtn {
  align-self: flex-start;
  min-height: 32px;
  padding: 0 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.dsm-btw__noteBtn:hover { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }

@media (hover: none), (pointer: coarse) {
  .dsm-btw { height: 30px; padding: 0 9px; }
  .dsm-btw__note { min-width: 232px; font-size: 12.5px; }
}
`;
		// src/btw/fork-here.ts
		/**
		* 保留来源。用 Host 声明过的 `gateway` 来源：前台判定只看 `mainView` 计数，
		* 不会把这里的临时保留误认成主视图。
		*/
		const RETAIN_SOURCE = "gateway";
		/** 会话标题上的 btw 后缀；Web 权限选择器那种"先原名、后标记"的读法。 */
		const BTW_TITLE_SUFFIX = " · BTW";
		/** 源会话没有标题时使用的名字。 */
		const BTW_TITLE_FALLBACK = "BTW";
		/**
		* 给分叉出来的会话起名：源标题加一个可识别的后缀。
		*
		* 已经是 btw 会话再分叉时不叠后缀——否则链一长就会出现 `标题 · BTW · BTW`。
		* @param sourceTitle - 源会话当前标题，可为空。
		* @returns 新标题。
		*/
		function composeBtwTitle(sourceTitle) {
			const base = (sourceTitle ?? "").trim();
			if (base === "") return BTW_TITLE_FALLBACK;
			if (base.endsWith(" · BTW")) return base;
			return `${base}${BTW_TITLE_SUFFIX}`;
		}
		/**
		* 读源会话在客户端列表里的标题。
		* @param sessions - Client Session 服务。
		* @param sessionId - 源会话。
		* @returns 标题，或 `undefined`（列表里还没有这一行时）。
		*/
		function readSourceTitle(sessions, sessionId) {
			try {
				const title = sessions.list?.getSnapshot().byId[sessionId]?.title;
				return typeof title === "string" ? title : void 0;
			} catch {
				return;
			}
		}
		/**
		* 读取事件窗口里最后一条**已落盘**事件的 seq。
		*
		* 分叉边界必须是真实事件 seq，正在流的 `transient` 事件还不算；窗口为空时
		* 返回 `undefined`，让调用方退化成 Host 的完成回合语义。
		* @param window - Session 事件窗口。
		* @returns 最大的 durable seq，或 `undefined`。
		*/
		function lastDurableSeq(window) {
			let last;
			for (const entry of window.entries) {
				if (entry.type !== "event") continue;
				const seq = entry.event.seq;
				if (typeof seq !== "number" || !Number.isFinite(seq)) continue;
				if (last === void 0 || seq > last) last = seq;
			}
			return last;
		}
		/**
		* 把任意抛出物整理成一句给人看的原因。
		* @param error - 捕获到的错误。
		* @returns 失败原因文本。
		*/
		function describeFailure(error) {
			if (error instanceof Error && error.message !== "") return error.message;
			const record = typeof error === "object" && error !== null ? error : void 0;
			if (typeof record?.message === "string" && record.message !== "") return record.message;
			if (typeof record?.code === "string" && record.code !== "") return record.code;
			return String(error);
		}
		/**
		* 读取源 Session 当前进度对应的分叉切点。
		* @param sessions - Client Session 服务。
		* @param sessionId - 源 Session。
		* @returns 最后一个已落盘事件的 seq，或 `undefined`。
		*/
		async function latestBoundary(sessions, sessionId) {
			const reference = sessions.retain(sessionId, { source: RETAIN_SOURCE });
			try {
				return lastDurableSeq((await reference.ready).eventSource.getSnapshot());
			} finally {
				reference.release();
			}
		}
		/** 保留重试的间隔（毫秒）。 */
		const RETAIN_RETRY_DELAY_MS = 60;
		/** 保留重试的次数。 */
		const RETAIN_ATTEMPTS = 8;
		/**
		* 等一会儿。
		* @param milliseconds - 等待时长。
		*/
		function sleep$1(milliseconds) {
			return new Promise((resolve) => {
				setTimeout(resolve, milliseconds);
			});
		}
		/**
		* 保留一个刚刚分叉出来的 Session。
		*
		* `sessions.retain` 对"客户端列表里还没认领的 id"会同步抛 `unknown session`：
		* 分叉的 Host 回执先到，列表行随后才 reconcile。这里做几次短重试把这个正常
		* 竞态吃掉，而不是把它当成失败。
		* @param sessions - Client Session 服务。
		* @param sessionId - 要保留的 Session。
		* @returns 已保留的引用。
		*/
		async function retainWithRetry(sessions, sessionId) {
			let lastError;
			for (let attempt = 0; attempt < RETAIN_ATTEMPTS; attempt += 1) try {
				return sessions.retain(sessionId, { source: RETAIN_SOURCE });
			} catch (error) {
				lastError = error;
				if (attempt + 1 < RETAIN_ATTEMPTS) await sleep$1(RETAIN_RETRY_DELAY_MS);
			}
			throw lastError instanceof Error ? lastError : new Error(String(lastError));
		}
		/**
		* 给新分叉的 Session 命名并切成只读。
		*
		* 两件事都走这个会话自己的写路径：标题走 `rename`（Host 会记成 `user` 来源的
		* 标题，之后自动标题不会再覆盖它），权限走 `/permission` 命令——与 Web 权限
		* 选择器同一条命令。标题失败只是少一个后缀，不算失败；只读失败才算失败。
		* @param sessions - Client Session 服务。
		* @param childId - 新分叉的 Session。
		* @param title - 要写入的标题。
		* @param preset - 只读预设名。
		* @returns 只读是否切换成功。
		*/
		async function prepareChild(sessions, childId, title, preset) {
			let reference;
			try {
				reference = await retainWithRetry(sessions, childId);
				const binding = await reference.ready;
				try {
					await binding.session.rename?.(title);
				} catch {}
				const result = await binding.session.command(`/permission ${preset}`);
				return result.ok && result.value?.matched === true;
			} catch {
				return false;
			} finally {
				reference?.release();
			}
		}
		/**
		* 从会话的当前进度分叉出一个只读会话，并把它显示出来。
		*
		* 顺序是刻意的：先取切点、再分叉、再切只读、最后才导航——保证用户落进去之前
		* 那个会话已经不可能写文件。
		* @param deps - Session 服务、导航动作与只读预设名。
		* @param sessionId - 正在运行的源 Session。
		* @returns 成功时的子会话身份与诊断信息，或失败原因。
		*/
		async function forkHere(deps, sessionId) {
			let atSeq;
			try {
				atSeq = await latestBoundary(deps.sessions, sessionId);
			} catch {
				atSeq = void 0;
			}
			let childId;
			try {
				childId = await deps.sessions.fork({
					sessionId,
					...atSeq === void 0 ? {} : { atSeq }
				});
			} catch (error) {
				return {
					ok: false,
					message: `分叉失败：${describeFailure(error)}`
				};
			}
			deps.onForked?.(childId, sessionId, atSeq);
			const readOnly = await prepareChild(deps.sessions, childId, composeBtwTitle(readSourceTitle(deps.sessions, sessionId)), deps.readOnlyPreset ?? "read-only");
			if (!readOnly) {
				try {
					await deps.discard?.(childId);
				} catch {}
				return {
					ok: false,
					message: `分叉成功，但没能把子会话切到只读预设「${deps.readOnlyPreset ?? "read-only"}」，已放弃切换`
				};
			}
			deps.mark?.(childId);
			deps.openSession(childId);
			return {
				ok: true,
				childId,
				atSeq,
				readOnly
			};
		}
		// src/btw/markers.ts
		/** Browser-preference key holding the remembered Session ids. */
		const BTW_MARKERS_KEY = "dsh.session-map.btw-sessions";
		/**
		* Resolve the browser's `localStorage`, or `undefined` where access throws.
		* @returns the usable storage, if any.
		*/
		function btwMarkerStorage() {
			try {
				if (typeof localStorage === "undefined") return void 0;
				return localStorage;
			} catch {
				return;
			}
		}
		/**
		* Read the persisted id list, ignoring anything malformed.
		* @param storage - the preference storage, if any.
		* @returns the remembered ids in insertion order.
		*/
		function readStored$2(storage) {
			if (storage === void 0) return [];
			try {
				const raw = storage.getItem(BTW_MARKERS_KEY);
				if (raw === null) return [];
				const parsed = JSON.parse(raw);
				if (!Array.isArray(parsed)) return [];
				return parsed.filter((item) => typeof item === "string");
			} catch {
				return [];
			}
		}
		/**
		* Build the marker store over one preference storage.
		* @param storage - where to persist ids; `undefined` keeps memory only.
		* @returns the store.
		*/
		function createBtwMarkers(storage) {
			const ids = new Set(readStored$2(storage));
			const listeners = /* @__PURE__ */ new Set();
			const persist = () => {
				if (storage === void 0) return;
				try {
					storage.setItem(BTW_MARKERS_KEY, JSON.stringify([...ids].slice(-500)));
				} catch {}
			};
			return {
				has: (sessionId) => ids.has(sessionId),
				add: (sessionId) => {
					if (ids.has(sessionId)) return;
					ids.add(sessionId);
					persist();
					for (const listener of [...listeners]) listener();
				},
				subscribe: (listener) => {
					listeners.add(listener);
					return () => {
						listeners.delete(listener);
					};
				}
			};
		}
		// src/btw/row-mark.ts
		/**
		* `sidebar.session.row.leading`: the brand bubble that marks a Session created
		* by the composer's `btw` action.
		*
		* The product owns that 16px cell: it is the seat its own status dot uses, and
		* a row with a higher-priority state (pending interaction, unread message, live
		* activity) replaces this occupant with that dot. So the mark appears exactly
		* when the row has nothing louder to say — which is the right moment for "this
		* one is a btw fork" to be readable.
		*
		* The occupant receives only the row's `sessionId`; everything else comes from
		* the plugin-run marker store.
		*
		* @module dsh-session-map/btw/row-mark
		*/
		/** Tooltip text: what the mark means in one sentence. */
		const MARK_TITLE = "btw 旁注会话：从某个会话的当前进度分叉出来的只读会话";
		/**
		* Build the row mark over one marker store.
		* @param markers - the btw session ids.
		* @returns the component to register into `sidebar.session.row.leading`.
		*/
		function createBtwRowMark(markers) {
			const glyph = createBtwGlyph("dsm-btw-mark__glyph", 12);
			function BtwRowMark(props) {
				const sessionId = props.sessionId;
				const [marked, setMarked] = react.useState(() => sessionId !== void 0 && markers.has(sessionId));
				react.useEffect(() => {
					if (sessionId === void 0) {
						setMarked(false);
						return;
					}
					setMarked(markers.has(sessionId));
					return markers.subscribe(() => {
						setMarked(markers.has(sessionId));
					});
				}, [sessionId]);
				if (sessionId === void 0 || !marked) return null;
				return react.createElement("span", {
					className: "dsm-btw-mark",
					title: MARK_TITLE,
					"aria-label": MARK_TITLE
				}, glyph);
			}
			return BtwRowMark;
		}
		// src/btw/index.ts
		/**
		* Install the feature: inject the stylesheet, then register the composer entry
		* once both the slot registry and the Client Session service are available.
		* @param ctx - browser root context of this plugin.
		*/
		function installBtw(ctx) {
			ctx.effect(() => {
				const element = document.createElement("style");
				element.textContent = BTW_CSS;
				document.head.appendChild(element);
				return () => {
					element.remove();
				};
			}, "btw: stylesheet");
			const markers = createBtwMarkers(btwMarkerStorage());
			ctx.inject(["slots", "sessions"], (scope) => {
				const slots = lookup$1(scope, "slots");
				const sessions = lookup$1(scope, "sessions");
				if (slots === void 0 || sessions === void 0) return;
				const BtwButton = createBtwButton({ forkHere: (sessionId) => forkHere({
					sessions,
					openSession: (id) => openSession(scope, id),
					discard: (id) => archiveSession(scope, id),
					mark: (id) => markers.add(id),
					onForked: (childId, parentId, atSeq) => recordFork({
						childId,
						parentId,
						...atSeq === void 0 ? {} : { atSeq }
					})
				}, sessionId) });
				scope.effect(() => slots.inject("conversation.input.left", () => slots.register({
					name: "conversation.input.left",
					id: "session-map-btw",
					order: 20
				}, BtwButton)), "btw: composer button");
				const BtwRowMark = createBtwRowMark(markers);
				scope.effect(() => slots.inject("sidebar.session.row.leading", () => slots.register({
					name: "sidebar.session.row.leading",
					id: "session-map-btw-mark",
					order: 20
				}, BtwRowMark)), "btw: session row mark");
			});
		}
		/**
		* Show one Session in the main view.
		*
		* The Workspace UI owns which Session the conversation area shows; a native
		* shell without it falls back to the Session controller's own `open`.
		* @param ctx - context to resolve the navigation service from.
		* @param sessionId - the Session to show.
		*/
		function openSession(ctx, sessionId) {
			const uiWorkspace = lookup$1(ctx, "uiWorkspace");
			if (uiWorkspace !== void 0 && typeof uiWorkspace.openSession === "function") {
				uiWorkspace.openSession(sessionId);
				return;
			}
			const sessions = lookup$1(ctx, "sessions");
			if (sessions !== void 0 && typeof sessions.open === "function") sessions.open(sessionId);
		}
		/**
		* Drop a Session that was created but must not be shown — the read-only switch
		* failed, so landing the user in it would break the feature's promise. The fork
		* attaches its child to the Session's workspace, so archiving takes the row out
		* of the list while keeping it recoverable.
		* @param ctx - context to resolve the archive service from.
		* @param sessionId - the Session to hide.
		*/
		async function archiveSession(ctx, sessionId) {
			const uiWorkspace = lookup$1(ctx, "uiWorkspace");
			if (uiWorkspace === void 0 || typeof uiWorkspace.archiveSession !== "function") return;
			await uiWorkspace.archiveSession(sessionId);
		}
		// src/agent-presets/model.ts
		/** 内置预设的文案 key；与内置预设界面共用 `settings.agentPreset` 词典。 */
		const BUILT_IN_PRESET_KEYS = {
			standard: {
				name: "presetStandardName",
				description: "presetStandardDescription"
			},
			chat: {
				name: "presetChatName",
				description: "presetChatDescription"
			},
			ptc: {
				name: "presetPtcName",
				description: "presetPtcDescription"
			},
			minimal: {
				name: "presetMinimalName",
				description: "presetMinimalDescription"
			},
			cordis: {
				name: "presetCordisName",
				description: "presetCordisDescription"
			}
		};
		/**
		* 是否是内置预设：内置预设不自己声明名称，文案由词典提供。
		* @param preset - 名单记录。
		* @returns 是内置预设时为 true。
		*/
		function isBuiltInPreset(preset) {
			return preset.name === void 0 && BUILT_IN_PRESET_KEYS[preset.id] !== void 0;
		}
		/**
		* 该预设是否依赖“代码工作工具”偏好。
		* @param preset - 名单记录。
		* @returns 仅内置 PTC 与极简模式为 true。
		*/
		function requiresCodingTools(preset) {
			return isBuiltInPreset(preset) && (preset.id === "ptc" || preset.id === "minimal");
		}
		/**
		* 从 Host 名单中取出可选择项：去掉加载失败的，按代码工作工具开关过滤。
		* @param rows - Host 名单。
		* @param developerTools - 代码工作工具是否开启。
		* @returns 保持名单顺序的可选项。
		*/
		function selectablePresets(rows, developerTools) {
			return rows.filter((row) => row.broken === void 0).filter((row) => developerTools || !requiresCodingTools(row)).map((row) => ({
				id: row.id,
				...row.name === void 0 ? {} : { name: row.name },
				...row.description === void 0 ? {} : { description: row.description }
			}));
		}
		/**
		* 当前可选项默认高亮的预设：被过滤或加载失败时退回到第一项。
		* @param rows - Host 名单。
		* @param options - 过滤后的可选项。
		* @returns 默认预设 id，没有可选项时为空字符串。
		*/
		function defaultPresetId(rows, options) {
			const marked = rows.find((row) => row.isDefault === true)?.id;
			if (marked !== void 0 && options.some((option) => option.id === marked)) return marked;
			return options[0]?.id ?? "";
		}
		/**
		* 解析一条预设的名称与说明；词典缺失时退回预设自己声明的文案或 id。
		* @param preset - 预设记录。
		* @param translate - `settings.agentPreset` 词典的翻译函数。
		* @returns 名称与可选说明。
		*/
		function presetDisplayText(preset, translate) {
			const keys = isBuiltInPreset(preset) ? BUILT_IN_PRESET_KEYS[preset.id] : void 0;
			if (keys !== void 0) {
				const name = translate(keys.name);
				const description = translate(keys.description);
				return {
					name: name === keys.name ? preset.name ?? preset.id : name,
					...description === keys.description ? { ...preset.description === void 0 ? {} : { description: preset.description } } : { description }
				};
			}
			return {
				name: preset.name ?? preset.id,
				...preset.description === void 0 ? {} : { description: preset.description }
			};
		}
		/**
		* 没有说明时使用的兜底文案。
		* @param translate - `settings.agentPreset` 词典的翻译函数。
		* @returns 本地化的“暂无描述”，词典不可用时使用中文兜底。
		*/
		function noDescriptionText(translate) {
			const text = translate("noDescription");
			return text === "noDescription" ? "暂无描述。" : text;
		}
		/**
		* 读取远端错误的可读原因；`details.reason` 比通用消息更具体时优先使用它。
		* @param failure - 远端错误。
		* @param fallback - 连消息都没有时的兜底。
		* @returns 可读原因。
		*/
		function failureReason(failure, fallback) {
			if (failure === null || typeof failure !== "object") return fallback;
			const value = failure;
			const details = value.details;
			if (details !== null && typeof details === "object" && "reason" in details) {
				const reason = details.reason;
				if (typeof reason === "string" && reason !== "") return reason;
			}
			if (typeof value.message === "string" && value.message !== "") return value.message;
			return fallback;
		}
		// src/agent-presets/bar.ts
		/**
		* 输入框上方的预设卡片横排。
		*
		* 新会话首页（空白会话）在输入框上方展示全部可选模式，每张卡片带名称
		* 与一句说明，点一下就切到对应预设。它只读当前会话的 preset 投影，
		* 投影尚未记录时读取会话当前装配的预设，再退回到名单默认项。
		*
		* 已开始对话的会话不显示这排卡片；内置的 hero 下拉与输入框工具行预设
		* 选择器保持原样，由产品自己维护。
		*
		* @module dsh-session-map/agent-presets/bar
		*/
		/**
		* 渲染卡片横排与可选的错误提示；没有可选项时不占位。
		* @param props - 状态与回调。
		* @returns 卡片横排，或 null。
		*/
		function PresetBarView({ options, currentId, pendingId, error, translate, onSelect }) {
			if (options.length === 0) return null;
			const busy = pendingId !== void 0;
			const cards = options.map((option) => {
				const text = presetDisplayText(option, translate);
				const selected = option.id === currentId;
				const pending = option.id === pendingId;
				const indicator = pending ? react.createElement("span", {
					className: "dsm-presets__spinner",
					"aria-hidden": true
				}) : selected ? react.createElement("span", {
					className: "dsm-presets__check",
					"aria-hidden": true
				}, react.createElement("svg", {
					width: 10,
					height: 10,
					viewBox: "0 0 10 10",
					fill: "none"
				}, react.createElement("path", {
					d: "M2 5.2 4.1 7.3 8 3.1",
					stroke: "currentColor",
					strokeWidth: 1.6,
					strokeLinecap: "round",
					strokeLinejoin: "round"
				}))) : null;
				return react.createElement("button", {
					key: option.id,
					type: "button",
					className: "dsm-presets__card",
					"data-preset-id": option.id,
					"data-selected": selected ? "true" : void 0,
					"data-pending": pending ? "true" : void 0,
					"aria-pressed": selected,
					"aria-busy": pending ? true : void 0,
					title: text.description,
					onClick: () => {
						if (!busy) onSelect(option.id);
					}
				}, react.createElement("span", { className: "dsm-presets__head" }, react.createElement("span", { className: "dsm-presets__name" }, text.name), indicator), react.createElement("span", { className: "dsm-presets__desc" }, text.description ?? noDescriptionText(translate)));
			});
			return react.createElement("section", {
				className: "dsm-presets",
				"aria-label": "选择会话模式"
			}, react.createElement("div", {
				className: "dsm-presets__row",
				role: "group",
				"aria-label": "会话模式",
				"data-busy": busy ? "true" : void 0
			}, cards), error === void 0 ? null : react.createElement("p", {
				className: "dsm-presets__error",
				role: "alert"
			}, error));
		}
		/** 词典尚未注入时的兜底翻译。 */
		const identityTranslate = (key) => key;
		/**
		* 创建卡片横排组件。
		* @param runtime - 共享名单与 Host 调用。
		* @returns 可注册进 `conversation.input.dock` 的组件。
		*/
		function createAgentPresetBar(runtime) {
			const { store, ensureRoster, loadComposed, selectPreset } = runtime;
			return function AgentPresetBar({ sessionId, useSessions, t }) {
				const translate = t ?? identityTranslate;
				const subscribe = react.useCallback((listener) => store.subscribe(listener), []);
				const getSnapshot = react.useCallback(() => store.getSnapshot(), []);
				const bar = react.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
				const blank = useSessions((state) => sessionId === void 0 ? false : state.byId[sessionId]?.blank === true);
				const projected = useSessions((state) => {
					if (sessionId === void 0) return null;
					const value = state.byId[sessionId]?.projectionValues?.agentPreset;
					return typeof value === "string" && value !== "" ? value : null;
				});
				const [local, setLocal] = react.useState({ sessionId });
				react.useEffect(() => {
					ensureRoster();
				}, [ensureRoster]);
				react.useEffect(() => {
					setLocal({ sessionId });
					if (sessionId === void 0 || !blank) return void 0;
					let cancelled = false;
					loadComposed(sessionId).then((id) => {
						if (cancelled || id === void 0) return;
						setLocal((prev) => prev.sessionId === sessionId ? {
							...prev,
							composed: id
						} : prev);
					});
					return () => {
						cancelled = true;
					};
				}, [
					sessionId,
					blank,
					loadComposed
				]);
				react.useEffect(() => {
					setLocal((prev) => {
						if (prev.sessionId !== sessionId || prev.choice === void 0) return prev;
						if (projected !== null && projected !== prev.choice.base) return {
							...prev,
							choice: void 0
						};
						return prev;
					});
				}, [sessionId, projected]);
				const same = local.sessionId === sessionId;
				const choice = same ? local.choice : void 0;
				const composed = same ? local.composed : void 0;
				const pendingId = same ? local.pendingId : void 0;
				const error = same ? local.error : void 0;
				let currentId = projected ?? "";
				if (projected === null) {
					if (choice !== void 0) currentId = choice.id;
					else if (composed !== void 0) currentId = composed;
					else currentId = bar.defaultId;
				} else if (choice !== void 0 && (projected === choice.base || projected === choice.id)) currentId = choice.id;
				const onSelect = react.useCallback((id) => {
					if (sessionId === void 0 || pendingId !== void 0) return;
					const base = projected;
					setLocal((prev) => prev.sessionId === sessionId ? {
						...prev,
						pendingId: id,
						error: void 0
					} : {
						sessionId,
						pendingId: id
					});
					selectPreset(sessionId, id).then((result) => {
						setLocal((prev) => {
							if (prev.sessionId !== sessionId) return prev;
							if (result.ok) return {
								...prev,
								pendingId: void 0,
								error: void 0,
								choice: {
									id: result.id,
									base
								}
							};
							const option = bar.options.find((item) => item.id === id);
							const name = option === void 0 ? id : presetDisplayText(option, translate).name;
							return {
								...prev,
								pendingId: void 0,
								error: `无法切换到「${name}」：${result.reason}`
							};
						});
					});
				}, [
					sessionId,
					pendingId,
					projected,
					selectPreset,
					bar.options,
					translate
				]);
				if (!blank || bar.options.length === 0) return null;
				return react.createElement(PresetBarView, {
					options: bar.options,
					currentId,
					pendingId,
					error,
					translate,
					onSelect
				});
			};
		}
		// src/agent-presets/css.ts
		/**
		* 预设卡片横排的组件样式。
		*
		* 宽度跟输入框卡片对齐（扣除两侧留白后同样以 `--dsh-composer-card-max-width`
		* 封顶）。卡片用主题 token 配色：选中态使用品牌蓝描边、浅蓝底和勾选标记；
		* 五张卡片在宽屏上等分填满，窄屏上按最小宽度保留可读性并横向滚动。
		*
		* @module dsh-session-map/agent-presets/css
		*/
		/** 预设卡片横排的组件样式表。 */
		const PRESET_BAR_CSS = `
.dsm-presets {
  box-sizing: border-box;
  width: calc(100% - 32px);
  max-width: var(--dsh-composer-card-max-width, 912px);
  margin: 0 auto;
}
.dsm-presets * {
  box-sizing: border-box;
}
.dsm-presets__row {
  display: flex;
  align-items: stretch;
  gap: 8px;
  margin: -4px -4px -2px;
  padding: 4px 4px 6px;
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior-x: contain;
  scroll-snap-type: x proximity;
  scrollbar-width: thin;
  scrollbar-color: var(--dsw-alias-scrollbar-bg-l2, var(--dsw-alias-border-l2)) transparent;
}
.dsm-presets__row::-webkit-scrollbar {
  height: 6px;
}
.dsm-presets__row::-webkit-scrollbar-track {
  background: transparent;
}
.dsm-presets__row::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: var(--dsw-alias-scrollbar-bg-l2, var(--dsw-alias-border-l2));
}
.dsm-presets__card {
  appearance: none;
  position: relative;
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  gap: 4px;
  min-width: 144px;
  margin: 0;
  padding: 10px 12px 11px;
  border: 1px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l3));
  border-radius: var(--dsw-radius-lg, 16px);
  background: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-label-primary);
  font: inherit;
  text-align: left;
  cursor: pointer;
  scroll-snap-align: start;
  transition: border-color .16s ease, background .16s ease, box-shadow .16s ease, opacity .16s ease;
}
.dsm-presets__card:hover {
  border-color: var(--dsw-alias-border-l4);
}
@media (hover: hover) {
  .dsm-presets__card:hover:not([data-selected="true"]) {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
.dsm-presets__card[data-selected="true"] {
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  background: color-mix(
    in srgb,
    var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 7%,
    var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2))
  );
  box-shadow: 0 0 0 3px color-mix(
    in srgb,
    var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 12%,
    transparent
  );
}
@media (hover: hover) {
  .dsm-presets__card[data-selected="true"]:hover {
    border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
    background: color-mix(
      in srgb,
      var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 10%,
      var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2))
    );
  }
}
.dsm-presets__card:focus-visible {
  outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));
  outline-offset: 2px;
}
.dsm-presets__card[data-pending="true"] {
  cursor: progress;
}
.dsm-presets__row[data-busy="true"] .dsm-presets__card:not([data-pending="true"]) {
  opacity: 0.62;
}
.dsm-presets__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}
.dsm-presets__name {
  min-width: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsm-presets__check {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  color: var(--dsw-alias-label-on-color, #fff);
}
.dsm-presets__check svg {
  display: block;
}
.dsm-presets__spinner {
  flex: none;
  width: 12px;
  height: 12px;
  border: 2px solid color-mix(
    in srgb,
    var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 25%,
    transparent
  );
  border-top-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  border-radius: 50%;
  animation: dsm-presets-spin .7s linear infinite;
}
@keyframes dsm-presets-spin {
  to {
    transform: rotate(360deg);
  }
}
.dsm-presets__desc {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 5;
  overflow: hidden;
  margin: 0;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
  font-size: 11.5px;
  font-weight: 400;
  line-height: 17px;
  overflow-wrap: anywhere;
}
.dsm-presets__card[data-selected="true"] .dsm-presets__desc {
  color: var(--dsw-alias-label-secondary);
}
.dsm-presets__error {
  margin: 2px 4px 0;
  padding: 6px 10px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent);
  color: var(--dsw-alias-state-error-primary);
  font-size: 11.5px;
  line-height: 1.55;
}
@media (pointer: coarse) {
  .dsm-presets__card {
    min-width: 158px;
    padding: 11px 12px;
  }
  .dsm-presets__desc {
    font-size: 12px;
    line-height: 18px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .dsm-presets__card {
    transition: none;
  }
}
`;
		// src/agent-presets/store.ts
		/**
		* 预设卡片横排的共享名单状态与 Host 调用。
		*
		* 订阅者只拿到已经过滤好的可选项与默认项；名单回到 `loading` / `error`
		* 时保留上一份列表，避免切换会话或连接重连时卡片突然消失。
		*
		* @module dsh-session-map/agent-presets/store
		*/
		const INITIAL = {
			status: "idle",
			error: null,
			options: [],
			defaultId: ""
		};
		/** 读取并持有当前 profile 的预设名单。 */
		var AgentPresetBarController = class {
			remote;
			/** 给组件订阅的只读状态。 */
			store;
			state = INITIAL;
			listeners = /* @__PURE__ */ new Set();
			rows = [];
			developerTools = true;
			loadGeneration = 0;
			/**
			* @param remote - `ctx.remote.agentPresets` 的调用面。
			*/
			constructor(remote) {
				this.remote = remote;
				this.store = {
					getSnapshot: () => this.state,
					subscribe: (listener) => {
						this.listeners.add(listener);
						return () => {
							this.listeners.delete(listener);
						};
					}
				};
			}
			/**
			* 记录代码工作工具开关；关闭时从列表里拿掉 PTC 与极简模式。
			* @param enabled - 开关当前值。
			*/
			setDeveloperTools(enabled) {
				if (this.developerTools === enabled) return;
				this.developerTools = enabled;
				if (this.rows.length === 0) return;
				this.publish("ready");
			}
			/**
			* 读取或重新读取名单。并发读取只让最新一次结果落地。
			* @returns 本次读取完成。
			*/
			async refresh() {
				const generation = ++this.loadGeneration;
				this.setState({
					...this.state,
					status: "loading",
					error: null
				});
				let result;
				try {
					result = await this.remote.list();
				} catch (error) {
					result = {
						ok: false,
						error: { message: failureReason(error, "读取预设失败") }
					};
				}
				if (generation !== this.loadGeneration) return;
				if (!result.ok) {
					if (result.error.code === "gateway/invocation-unavailable") {
						this.rows = [];
						this.setState({
							status: "unavailable",
							error: null,
							options: [],
							defaultId: ""
						});
						return;
					}
					const error = failureReason(result.error, "读取预设失败");
					this.setState({
						...this.state,
						status: this.state.options.length > 0 ? "ready" : "error",
						error
					});
					return;
				}
				const presets = result.value.presets;
				this.rows = Array.isArray(presets) ? presets : [];
				this.publish(this.rows.length === 0 ? "unavailable" : "ready");
			}
			/**
			* 首次进入时读取名单；已有数据或正在读取时不重复请求。
			* @returns 本次等待的读取。
			*/
			async ensure() {
				if (this.state.status === "ready" || this.state.status === "loading" || this.state.status === "unavailable") return;
				await this.refresh();
			}
			publish(status) {
				const options = selectablePresets(this.rows, this.developerTools);
				this.setState({
					status: options.length === 0 ? "unavailable" : status,
					error: this.state.error,
					options,
					defaultId: defaultPresetId(this.rows, options)
				});
			}
			setState(next) {
				if (next.status === this.state.status && next.error === this.state.error && next.defaultId === this.state.defaultId && next.options === this.state.options) return;
				this.state = next;
				for (const listener of this.listeners) listener();
			}
		};
		/**
		* 读取会话当前装配的预设；日志还没有记录 preset 的空白会话需要它。
		* @param remote - Host 远端。
		* @param sessionId - 当前 Session。
		* @returns 预设 id；没有或读取失败时返回 undefined。
		*/
		async function composedPreset(remote, sessionId) {
			try {
				const result = await remote.composed(sessionId);
				return result.ok && typeof result.value === "string" && result.value !== "" ? result.value : void 0;
			} catch {
				return;
			}
		}
		/**
		* 让 Host 把当前会话切到指定预设。
		* @param remote - Host 远端。
		* @param sessionId - 当前 Session。
		* @param presetId - 目标预设。
		* @returns 成功时的实际预设 id，或拒绝原因。
		*/
		async function selectPreset(remote, sessionId, presetId) {
			try {
				const result = await remote.select(sessionId, presetId);
				if (result.ok) return {
					ok: true,
					id: typeof result.value === "string" ? result.value : presetId
				};
				return {
					ok: false,
					reason: failureReason(result.error, "切换失败")
				};
			} catch (error) {
				return {
					ok: false,
					reason: failureReason(error, "切换失败")
				};
			}
		}
		// src/agent-presets/index.ts
		/** 卡片横排所在的列表插槽。 */
		const PRESET_BAR_SLOT = "conversation.input.dock";
		/** 本条目在 dock 里的稳定 id。 */
		const ENTRY_ID$3 = "session-map-agent-presets";
		/** 排在其它 dock 条目之后，紧贴输入框卡片。 */
		const ENTRY_ORDER$3 = 50;
		/** 设置文档更新的远端事件与预设默认值所在的命名空间。 */
		const SETTINGS_EVENT = "settings/document-updated";
		const AGENT_PRESET_SETTINGS_NS = "agent-preset-registry";
		/**
		* 安装卡片横排。
		* @param ctx - 浏览器根上下文。
		*/
		function installAgentPresetBar(ctx) {
			if (lookup$1(ctx, "slots") === void 0) return;
			ctx.effect(() => {
				const element = document.createElement("style");
				element.textContent = PRESET_BAR_CSS;
				document.head.appendChild(element);
				return () => {
					element.remove();
				};
			}, "agent-presets: stylesheet");
			ctx.inject([
				"slots",
				"remote",
				"remote:agentPresets"
			], (scope) => {
				const scopedSlots = lookup$1(scope, "slots");
				const presets = lookup$1(scope, "remote:agentPresets");
				if (scopedSlots === void 0 || presets === void 0) return;
				const remoteEvents = lookup$1(scope, "remote");
				const controller = new AgentPresetBarController(presets);
				const ensureRoster = () => controller.ensure();
				const loadComposed = (sessionId) => composedPreset(presets, sessionId);
				const selectForSession = (sessionId, presetId) => selectPreset(presets, sessionId, presetId);
				const AgentPresetBar = createAgentPresetBar({
					store: controller.store,
					ensureRoster,
					loadComposed,
					selectPreset: selectForSession
				});
				scope.effect(() => {
					controller.refresh();
					const disposers = [];
					const events = scope;
					if (typeof events.on === "function") disposers.push(events.on("connection/reset", () => {
						controller.refresh();
					}));
					if (remoteEvents !== void 0 && typeof remoteEvents.$on === "function") try {
						disposers.push(remoteEvents.$on(SETTINGS_EVENT, (namespace) => {
							if (namespace === AGENT_PRESET_SETTINGS_NS) controller.refresh();
						}));
					} catch {}
					return () => {
						for (const dispose of disposers) dispose();
					};
				}, "agent-presets: roster refresh");
				scope.inject(["configForms"], (configScope) => {
					const enabled = lookup$1(configScope, "configForms")?.developerTools?.enabled;
					if (enabled === void 0) return;
					configScope.effect(() => {
						controller.setDeveloperTools(enabled.getSnapshot());
						return enabled.subscribe(() => {
							controller.setDeveloperTools(enabled.getSnapshot());
						});
					}, "agent-presets: developer tools gate");
				});
				scope.effect(() => scopedSlots.inject(PRESET_BAR_SLOT, () => scopedSlots.register({
					name: PRESET_BAR_SLOT,
					id: ENTRY_ID$3,
					order: ENTRY_ORDER$3,
					locale: "settings.agentPreset"
				}, AgentPresetBar)), "agent-presets: flat preset cards");
			});
		}
		// src/model-provider/index.ts
		/**
		* 输入框底部的供应商文本：在模型按钮旁边单独显示当前供应商名称。
		*
		* 不改产品的模型按钮，也不覆盖 `conversation.input.model.label` 插槽：模型
		* 按钮保持原样（模型名 + 强度 + 菜单），供应商只是它左侧的一段普通文本，
		* 按钮；文本显示成「供应商 • 」，其中圆点是外置文本的一部分。条目挂在
		* `conversation.input.right` 列表插槽里，紧挨着模型按钮；当前供应商从
		* 模型选择插件共享的 `ctx.modelDirectories` 读取，
		* 切换模型时跟随更新。
		*
		* 不依赖产品的浏览器包，只用本地结构类型；`modelDirectories` 是可选能力，
		* 没有模型选择插件的组合自动跳过。输入框空间不足、模型按钮收成图标时，
		* 供应商文本也一起隐藏。
		*
		* @module dsh-session-map/model-provider
		*/
		/** 供应商文本所在的列表插槽。 */
		const MODEL_PROVIDER_SLOT = "conversation.input.right";
		/** 本条目在列表插槽里的稳定 id。 */
		const ENTRY_ID$2 = "session-map-model-provider";
		/** 排在已有右侧控件之后，紧邻模型按钮。 */
		const ENTRY_ORDER$2 = 90;
		/** 列表条目样式；只在模型按钮已收成图标的紧凑行里一并隐藏。 */
		const MODEL_PROVIDER_CSS = `
.dsm-model-provider {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  /* 收起与模型按钮之间的固定间距，让「供应商 • 模型」读成一个整体；
     模型按钮自带 8px 左内边距，圆点后面正好留出自然的呼吸空间。 */
  margin-right: -12px;
  min-width: 0;
  max-width: 180px;
  font-size: 13px;
  line-height: 20px;
  font-weight: 400;
  color: var(--dsw-alias-label-secondary, inherit);
  white-space: nowrap;
  user-select: text;
}
.dsm-model-provider__name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dsm-model-provider__separator {
  flex: none;
  /* 与供应商名同色、用实心圆点，避免在缩放下淡到看不见。 */
  color: inherit;
}
[data-model-compact] .dsm-model-provider {
  display: none;
}
`;
		/**
		* 从快照里取当前供应商的显示名。
		* @param snapshot - 模型目录快照。
		* @returns 供应商显示名；没有当前选择时为 undefined。
		*/
		function providerNameOf(snapshot) {
			if (snapshot.current === null) return void 0;
			return snapshot.groups.find((item) => item.id === snapshot.current?.provider)?.name ?? snapshot.current.provider;
		}
		/**
		* 创建供应商文本组件。
		* @param directories - 共享的模型目录服务。
		* @returns 可注册进 `conversation.input.right` 的列表条目。
		*/
		function createModelProvider(directories) {
			/**
			* 订阅一个 Session 的模型目录，渲染当前供应商文本。
			* @param props.store - 该 Session 共享的模型目录 store。
			*/
			function ProviderObserver({ store }) {
				const subscribe = react.useCallback((listener) => store.subscribe(listener), [store]);
				const getSnapshot = react.useCallback(() => store.getSnapshot(), [store]);
				const name = providerNameOf(react.useSyncExternalStore(subscribe, getSnapshot, getSnapshot));
				if (name === void 0) return null;
				return react.createElement("span", {
					className: "dsm-model-provider",
					title: name
				}, [react.createElement("span", {
					key: "name",
					className: "dsm-model-provider__name"
				}, name), react.createElement("span", {
					key: "separator",
					className: "dsm-model-provider__separator",
					"aria-hidden": true
				}, "•")]);
			}
			return function ModelProvider({ sessionId }) {
				if (sessionId === void 0) return null;
				let directory;
				try {
					directory = directories.directoryFor(sessionId);
				} catch {
					return null;
				}
				return react.createElement(ProviderObserver, { store: directory.store });
			};
		}
		/**
		* 安装供应商文本：注入样式，等模型目录服务就绪后在右侧列表插槽注册条目。
		* @param ctx - 浏览器根上下文。
		*/
		function installModelProvider(ctx) {
			const slots = lookup$1(ctx, "slots");
			if (slots === void 0) return;
			ctx.effect(() => {
				const element = document.createElement("style");
				element.textContent = MODEL_PROVIDER_CSS;
				document.head.appendChild(element);
				return () => {
					element.remove();
				};
			}, "model-provider: stylesheet");
			ctx.inject(["modelDirectories"], (scope) => {
				const directories = lookup$1(scope, "modelDirectories");
				if (directories === void 0) return;
				const ModelProvider = createModelProvider(directories);
				scope.effect(() => slots.inject(MODEL_PROVIDER_SLOT, () => slots.register({
					name: MODEL_PROVIDER_SLOT,
					id: ENTRY_ID$2,
					order: ENTRY_ORDER$2
				}, ModelProvider)), "model-provider: provider text");
			});
		}
		// src/model-cards/model.ts
		/** 沿用提供商默认等级时显示的文案。 */
		const PROVIDER_DEFAULT_LABEL = "Default";
		/** 模型不提供可调推理等级时显示的说明。 */
		const NO_REASONING_LABEL = "无推理等级";
		/** `off` 默认隐藏的内置通道。 */
		const OFF_HIDDEN_PROVIDERS = /* @__PURE__ */ new Set(["deepseek-account", "deepseek-official"]);
		/**
		* 两个模型的完整选项键。
		* @param providerId - 提供商 id。
		* @param modelId - 模型 id。
		* @returns 可安全放进 DOM 属性的稳定键。
		*/
		function modelKey(providerId, modelId) {
			return JSON.stringify([providerId, modelId]);
		}
		/**
		* 一个模型加推理等级的选项键。
		* @param providerId - 提供商 id。
		* @param modelId - 模型 id。
		* @param effort - 推理等级 id；`undefined` 表示提供商默认等级。
		* @returns 可安全放进 DOM 属性的稳定键。
		*/
		function levelKey(providerId, modelId, effort) {
			return JSON.stringify([
				providerId,
				modelId,
				effort ?? null
			]);
		}
		/**
		* 把 DeepSeek 账号与官方通道移到前面，其余提供商保持目录顺序。
		* @param groups - 目录返回的提供商分组。
		* @returns 排好序的新数组。
		*/
		function orderModelProviders(groups) {
			const rank = (id) => id === "deepseek-account" ? 0 : id === "deepseek-official" ? 1 : 2;
			return [...groups].sort((left, right) => rank(left.id) - rank(right.id));
		}
		/**
		* 提供商在卡片上的显示名。
		* @param group - 提供商分组。
		* @returns 显示名；没有名称时使用 id。
		*/
		function providerDisplayName(group) {
			if (group.id === "deepseek-account") return "DeepSeek 账号";
			return group.name !== "" ? group.name : group.id;
		}
		/**
		* 解析提供商标记在当前语言里的文字。
		* @param text - 字面文字或各语言词典。
		* @param locale - 当前语言。
		* @returns 用于显示的字符串；无法解析时为空字符串。
		*/
		function resolveBadgeTextOf(text, locale) {
			if (typeof text === "string") return text;
			const language = locale.split("-")[0] ?? locale;
			return text[locale] ?? text[language] ?? text.zh ?? text.en ?? Object.values(text)[0] ?? "";
		}
		/** 在缺少语言服务时，优先取简体中文。 */
		const fallbackResolveBadge = (text) => resolveBadgeTextOf(text, "zh");
		/**
		* 读取目录里的语言偏好。
		* @param service - 带语言快照的服务。
		* @returns 当前语言代码；无法读取时为 `zh`。
		*/
		function currentLocaleOf(service) {
			if (service === null || typeof service !== "object") return "zh";
			const candidate = service;
			try {
				const snapshot = typeof candidate.getLocale === "function" ? candidate.getLocale() : candidate.getSnapshot?.();
				if (snapshot !== null && typeof snapshot === "object") {
					const value = snapshot;
					const selected = value.locale ?? value.language ?? value.id ?? value.active;
					if (typeof selected === "string" && selected !== "") return selected;
				}
			} catch {}
			return "zh";
		}
		/**
		* 一个模型实际展示的推理选项。
		* @param providerId - 提供商 id。
		* @param model - 目录里的模型。
		* @returns 按目录顺序排列的等级；没有可调等级时为空数组。
		*/
		function effortChoicesFor(providerId, model) {
			const reasoning = model.reasoning;
			if (reasoning === void 0) return [];
			const offered = OFF_HIDDEN_PROVIDERS.has(providerId) ? reasoning.efforts.filter((effort) => effort.id !== "off" || effort.id === reasoning.defaultEffort) : reasoning.efforts;
			const choices = [];
			if (reasoning.defaultEffort === void 0) choices.push({
				effort: void 0,
				label: PROVIDER_DEFAULT_LABEL,
				id: "provider-default"
			});
			for (const effort of offered) choices.push({
				effort: effort.id,
				label: effort.name,
				id: `effort:${effort.id}`
			});
			return choices;
		}
		/**
		* 当前模型实际生效的推理等级。
		* @param model - 目录里的模型。
		* @param current - 当前保存的模型选择。
		* @returns 推理等级 id；没有时沿用默认等级或被保留的旧值。
		*/
		function effectiveEffortOf(model, current) {
			return current?.reasoningEffort ?? model.reasoning?.defaultEffort;
		}
		/**
		* 把模型选择失败整理成用户能读懂的文字。
		* @param error - 远端返回的失败信息。
		* @returns 可直接显示的错误文字。
		*/
		function modelOperationFailure(error) {
			if (error?.code === "session/writer-held") return "模型操作失败：当前会话已被占用，可能是其他正在运行的 DSH 导致的。请退出其他正在运行的 DSH 后重试。";
			const detail = [error?.code === void 0 || error.code === "" ? void 0 : error.code, error?.message === void 0 || error.message === "" ? void 0 : error.message].filter((value) => value !== void 0).join(": ");
			return `模型操作失败：${detail === "" ? "未知错误" : detail}`;
		}
		/**
		* 把目录快照整理成一次渲染需要的卡片与选中状态。
		* @param state - 该会话共享的模型目录快照。
		* @param resolveText - 解析模型标记文字的函数。
		* @returns 平铺卡片与键盘进入网格时的焦点目标。
		*/
		function buildModelCardsView(state, resolveText = fallbackResolveBadge) {
			const groups = orderModelProviders(state.groups);
			const showProviders = groups.length > 1;
			let selectedOptionKey;
			let firstOptionKey;
			let firstSelectedCardOptionKey;
			const cards = [];
			for (const group of groups) {
				const providerName = providerDisplayName(group);
				for (const model of group.models) {
					const key = modelKey(group.id, model.id);
					const selected = state.current !== null && state.current.provider === group.id && state.current.model === model.id;
					const effectiveEffort = effectiveEffortOf(model, state.current);
					const levels = effortChoicesFor(group.id, model).map((choice) => {
						const optionKey = levelKey(group.id, model.id, choice.effort);
						const isSelected = selected && choice.effort === effectiveEffort;
						if (firstOptionKey === void 0) firstOptionKey = optionKey;
						if (selected && firstSelectedCardOptionKey === void 0) firstSelectedCardOptionKey = optionKey;
						if (isSelected) selectedOptionKey = optionKey;
						return {
							key: optionKey,
							effort: choice.effort,
							label: choice.label,
							selected: isSelected
						};
					});
					if (levels.length === 0) {
						if (firstOptionKey === void 0) firstOptionKey = key;
						if (selected) {
							selectedOptionKey = key;
							firstSelectedCardOptionKey = key;
						}
					}
					cards.push({
						key,
						providerId: group.id,
						providerName,
						modelId: model.id,
						modelName: model.name,
						badgeText: model.badge === void 0 ? void 0 : resolveText(model.badge.text),
						selected,
						levels
					});
				}
			}
			return {
				cards,
				showProviders,
				selectedOptionKey,
				tabbableKey: selectedOptionKey ?? firstSelectedCardOptionKey ?? firstOptionKey,
				busy: state.pending !== null || state.status === "selecting"
			};
		}
		// src/model-cards/icons.ts
		/**
		* 模型卡片使用的内联图标。
		*
		* 勾选标记跟随文字颜色，并对辅助技术隐藏；选中状态由按钮的
		* `aria-pressed` 属性承载。
		*
		* @module dsh-session-map/model-cards/icons
		*/
		/**
		* 选中卡片右上角的勾选标记。
		* @param props - 尺寸与类名。
		* @returns 勾选图标。
		*/
		function CheckIcon({ className, size = 11 }) {
			return react.createElement("svg", {
				className,
				width: size,
				height: size,
				viewBox: "0 0 12 12",
				fill: "none",
				"aria-hidden": true,
				focusable: false
			}, react.createElement("path", {
				d: "M2.4 6.2 4.9 8.7 9.6 3.6",
				stroke: "currentColor",
				strokeWidth: 1.7,
				strokeLinecap: "round",
				strokeLinejoin: "round"
			}));
		}
		// src/model-cards/panel.ts
		/**
		* 模型卡片的纯展示组件。
		*
		* 每张卡片把模型名称与它自己的推理等级放在一起。有等级的模型以每个等级
		* 作为可切换的选项；没有等级的模型以整张卡片作为唯一的模型选项。网格常驻
		* 在页面上，选项使用原生按钮与按下状态，不冒充临时菜单。
		*
		* @module dsh-session-map/model-cards/panel
		*/
		const h$3 = react.createElement;
		/** 计算一个模型在可访问名称里的完整称呼。 */
		function modelLabelOf(card, showProvider) {
			const base = showProvider ? `${card.providerName} · ${card.modelName}` : card.modelName;
			return card.badgeText === void 0 || card.badgeText === "" ? base : `${base} ${card.badgeText}`;
		}
		/** 卡片顶部：模型身份、提供商标记和固定的选中标记位置。 */
		function ModelCardTop({ card, showProvider }) {
			return h$3("span", { className: "dsm-models__cardTop" }, h$3("span", { className: "dsm-models__identity" }, h$3("span", { className: "dsm-models__meta" }, showProvider ? h$3("span", { className: "dsm-models__provider" }, card.providerName) : null, card.badgeText === void 0 || card.badgeText === "" ? null : h$3("span", { className: "dsm-models__badge" }, card.badgeText)), h$3("span", { className: "dsm-models__modelLine" }, h$3("span", { className: "dsm-models__modelName" }, card.modelName))), h$3("span", {
				className: "dsm-models__checkSlot",
				"aria-hidden": true
			}, card.selected ? h$3("span", { className: "dsm-models__check" }, h$3(CheckIcon, { size: 10 })) : null));
		}
		/**
		* 渲染一张模型卡片。
		* @param props - 卡片视图、当前 Tab 目标与选择回调。
		* @returns 模型卡片。
		*/
		function ModelCardItem({ card, showProvider, tabbableKey, disabled, onChooseModel, onChooseLevel }) {
			const modelLabel = modelLabelOf(card, showProvider);
			const cardData = {
				"data-provider-id": card.providerId,
				"data-model-id": card.modelId,
				"data-selected": card.selected ? "true" : void 0,
				"data-dsm-model-card": ""
			};
			if (card.levels.length === 0) return h$3("button", {
				type: "button",
				className: "dsm-models__card dsm-models__card--button",
				"aria-pressed": card.selected,
				"aria-label": `${modelLabel}，${NO_REASONING_LABEL}`,
				"aria-disabled": disabled ? true : void 0,
				"data-option-key": card.key,
				"data-dsm-model-option": "",
				tabIndex: card.key === tabbableKey ? 0 : -1,
				title: modelLabel,
				onClick: () => {
					onChooseModel(card);
				},
				...cardData
			}, h$3(ModelCardTop, {
				card,
				showProvider
			}), h$3("span", { className: "dsm-models__noLevels" }, NO_REASONING_LABEL));
			return h$3("div", {
				className: "dsm-models__card",
				role: "group",
				"aria-label": modelLabel,
				...cardData
			}, h$3(ModelCardTop, {
				card,
				showProvider
			}), h$3("span", { className: "dsm-models__levels" }, h$3("span", {
				className: "dsm-models__levelsLabel",
				"aria-hidden": true
			}, "推理等级"), h$3("span", { className: "dsm-models__chips" }, card.levels.map((level) => h$3("button", {
				key: level.key,
				type: "button",
				className: "dsm-models__chip",
				"aria-pressed": level.selected,
				"aria-label": `${modelLabel}，推理等级 ${level.label}`,
				"aria-disabled": disabled ? true : void 0,
				"data-option-key": level.key,
				"data-effort-id": level.effort ?? "default",
				"data-selected": level.selected ? "true" : void 0,
				"data-dsm-model-option": "",
				tabIndex: level.key === tabbableKey ? 0 : -1,
				title: `${modelLabel} · ${level.label}`,
				onClick: () => {
					onChooseLevel(card, level);
				}
			}, level.label)))));
		}
		// src/model-cards/team.ts
		/**
		* 常驻网格下方的智能体团队协作控制。
		*
		* 开启与关闭两个按钮直接展示，不再先展开设置面板。状态仍来自会话的
		* `agentTeam` 投影，保存仍调用原来的 `remote.agentTeams.setEnabled`。
		* 已记录模型请求后关闭时会先要求确认，规则与产品内置菜单一致。
		*
		* @module dsh-session-map/model-cards/team
		*/
		const h$2 = react.createElement;
		/** 读取异常的文字内容。 */
		function messageOf$1(error) {
			return error instanceof Error ? error.message : String(error);
		}
		/**
		* 关闭团队协作是否需要先确认。
		* @param currentEnabled - 当前保存的团队开关。
		* @param nextEnabled - 用户这次选择的开关。
		* @param lastUsed - 会话模型选择投影里的最近一次请求选择。
		* @returns 只有当前开启、目标关闭且已记录模型请求时为真。
		*/
		function needsTeamDisableConfirmation(currentEnabled, nextEnabled, lastUsed) {
			return currentEnabled && !nextEnabled && lastUsed !== null && lastUsed !== void 0;
		}
		/**
		* 渲染常驻的团队协作按钮行与关闭确认。
		* @param props - 会话、投影钩子与保存函数。
		* @returns 团队协作控制；投影不可用或位于子代理时为空。
		*/
		function TeamControl({ sessionId, useProjection, useSession, useSessions, setTeamEnabled }) {
			const teamMode = useProjection("agentTeam");
			const modelSelection = useProjection("modelSelection");
			const addressedChild = useSession((snapshot) => snapshot.subagent !== null && snapshot.subagent !== void 0);
			const listedChild = useSessions((state) => state.byId[sessionId]?.origin === "subagent");
			const [saving, setSaving] = react.useState(false);
			const [error, setError] = react.useState(void 0);
			const [confirmOpen, setConfirmOpen] = react.useState(false);
			if (teamMode === void 0 || addressedChild || listedChild) return null;
			const save = (next) => {
				if (saving) return;
				setSaving(true);
				setError(void 0);
				setTeamEnabled(sessionId, next).then((failure) => {
					setSaving(false);
					if (failure !== null) {
						setError(failure);
						return;
					}
					setConfirmOpen(false);
					setError(void 0);
				}, (reason) => {
					setSaving(false);
					setError(messageOf$1(reason));
				});
			};
			const choose = (next) => {
				if (saving) return;
				if (next === teamMode.enabled) {
					setError(void 0);
					return;
				}
				if (needsTeamDisableConfirmation(teamMode.enabled, next, modelSelection?.lastUsed)) {
					setError(void 0);
					setConfirmOpen(true);
					return;
				}
				save(next);
			};
			return h$2("div", {
				className: "dsm-models__team",
				"data-dsm-team-control": ""
			}, h$2("span", { className: "dsm-models__teamLabel" }, "智能体团队协作"), h$2("div", {
				className: "dsm-models__teamActions",
				role: "group",
				"aria-label": "智能体团队协作",
				"aria-busy": saving ? true : void 0
			}, h$2("button", {
				type: "button",
				className: "dsm-models__teamButton",
				"aria-pressed": !teamMode.enabled,
				"aria-disabled": saving ? true : void 0,
				"data-selected": !teamMode.enabled ? "true" : void 0,
				"data-dsm-team-option": "off",
				onClick: () => {
					choose(false);
				}
			}, "关闭"), h$2("button", {
				type: "button",
				className: "dsm-models__teamButton",
				"aria-pressed": teamMode.enabled,
				"aria-disabled": saving ? true : void 0,
				"data-selected": teamMode.enabled ? "true" : void 0,
				"data-dsm-team-option": "on",
				onClick: () => {
					choose(true);
				}
			}, "开启")), error === void 0 || confirmOpen ? null : h$2("p", {
				className: "dsm-models__teamError",
				role: "alert"
			}, `无法确认智能体团队协作设置已保存，请重试：${error}`), confirmOpen ? h$2(TeamDisableDialog, {
				saving,
				error,
				onCancel: () => {
					if (saving) return;
					setConfirmOpen(false);
					setError(void 0);
				},
				onConfirm: () => {
					save(false);
				}
			}) : null);
		}
		/**
		* 已记录模型请求后关闭团队协作时的原生确认对话框。
		* @param props - 保存状态、错误与确认回调。
		* @returns 原生模态对话框。
		*/
		function TeamDisableDialog({ saving, error, onCancel, onConfirm }) {
			const dialogRef = react.useRef(null);
			const titleId = react.useId();
			const descriptionId = react.useId();
			const warningId = react.useId();
			react.useEffect(() => {
				const dialog = dialogRef.current;
				if (dialog === null) return void 0;
				if (!dialog.open) dialog.showModal();
				return () => {
					if (dialog.open) dialog.close();
				};
			}, []);
			return h$2("dialog", {
				ref: dialogRef,
				className: "dsm-models__confirm",
				"aria-labelledby": titleId,
				"aria-describedby": `${descriptionId} ${warningId}`,
				onCancel: (event) => {
					event.preventDefault();
					if (!saving) onCancel();
				}
			}, h$2("h2", {
				className: "dsm-models__confirmTitle",
				id: titleId
			}, "确认关闭智能体团队协作？"), h$2("p", {
				className: "dsm-models__confirmCopy",
				id: descriptionId
			}, "对话过程中关闭智能体团队协作，将停止共享任务工具和团队协调指令。"), h$2("p", {
				className: "dsm-models__confirmCopy",
				id: warningId
			}, "关闭后可能影响缓存复用、增加后续 token 用量与开销，并影响当前任务的协作效果。"), error === void 0 ? null : h$2("p", {
				className: "dsm-models__confirmError",
				role: "alert"
			}, `无法确认智能体团队协作设置已保存，请重试：${error}`), h$2("div", { className: "dsm-models__confirmActions" }, h$2("button", {
				type: "button",
				className: "dsm-models__confirmButton",
				disabled: saving,
				autoFocus: true,
				onClick: onCancel
			}, "取消"), h$2("button", {
				type: "button",
				className: "dsm-models__confirmButton dsm-models__confirmButton--primary",
				disabled: saving,
				onClick: onConfirm
			}, "确认关闭")));
		}
		// src/model-cards/dock.ts
		/**
		* 输入框上方常驻的模型卡片网格。
		*
		* 只在空白新会话首页显示，位置紧接在模式预设卡片下方；不再有触发器，
		* 也不需要点击展开。每次选择仍提交给共享的模型目录，成功后由目录快照
		* 更新选中样式，原本的输入框模型按钮和菜单保持原样。
		*
		* @module dsh-session-map/model-cards/dock
		*/
		const h$1 = react.createElement;
		/** 读取异常的文字内容。 */
		function messageOf(error) {
			return error instanceof Error ? error.message : String(error);
		}
		/**
		* 仅在空白新会话显示常驻模型网格。
		* @param props - 会话、空白状态钩子与共享模型目录。
		* @returns 模型网格或空。
		*/
		function ModelCardsDock({ sessionId, useSessions, useProjection, useSession, directory, resolveText, setTeamEnabled }) {
			if (!useSessions((state) => state.byId[sessionId]?.blank === true)) return null;
			return h$1(ModelCardsGrid, {
				directory,
				resolveText,
				team: setTeamEnabled === void 0 || useProjection === void 0 || useSession === void 0 ? void 0 : {
					sessionId,
					useProjection,
					useSession,
					useSessions,
					setTeamEnabled
				}
			});
		}
		/**
		* 订阅目录快照并绘制全部模型卡片。
		* @param props - 共享目录与标记文字解析函数。
		* @returns 常驻网格。
		*/
		function ModelCardsGrid({ directory, resolveText, team }) {
			const subscribe = react.useCallback((listener) => directory.store.subscribe(listener), [directory]);
			const getSnapshot = react.useCallback(() => directory.store.getSnapshot(), [directory]);
			const state = react.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
			const view = react.useMemo(() => buildModelCardsView(state, resolveText), [state, resolveText]);
			const [actionError, setActionError] = react.useState(void 0);
			const rootRef = react.useRef(null);
			const submittingRef = react.useRef(false);
			const busy = view.busy;
			react.useEffect(() => {
				directory.load().catch(() => {});
			}, [directory]);
			const submit = (selection) => {
				if (busy || submittingRef.current) return;
				submittingRef.current = true;
				setActionError(void 0);
				directory.select(selection).then((result) => {
					submittingRef.current = false;
					if (result.ok) {
						setActionError(void 0);
						return;
					}
					setActionError(modelOperationFailure(result.error));
				}, (error) => {
					submittingRef.current = false;
					setActionError(`模型操作失败：${messageOf(error)}`);
				});
			};
			const chooseModel = (card) => {
				if (busy || submittingRef.current) return;
				if (card.selected) {
					setActionError(void 0);
					return;
				}
				submit({
					provider: card.providerId,
					model: card.modelId
				});
			};
			const chooseLevel = (card, level) => {
				if (busy || submittingRef.current) return;
				if (level.selected) {
					setActionError(void 0);
					return;
				}
				submit({
					provider: card.providerId,
					model: card.modelId,
					...level.effort === void 0 ? {} : { reasoningEffort: level.effort }
				});
			};
			const onKeyDown = (event) => {
				if (event.nativeEvent.isComposing) return;
				const target = event.target;
				if (!(target instanceof HTMLElement) || target.dataset.dsmModelOption === void 0) return;
				if (![
					"ArrowDown",
					"ArrowUp",
					"ArrowLeft",
					"ArrowRight",
					"Home",
					"End"
				].includes(event.key)) return;
				const items = Array.from(rootRef.current?.querySelectorAll("[data-dsm-model-option]") ?? []).filter((item) => item.getAttribute("aria-disabled") !== "true" && !item.disabled);
				if (items.length === 0) return;
				const active = items.indexOf(target);
				if (active < 0) return;
				event.preventDefault();
				const previous = (active - 1 + items.length) % items.length;
				const next = (active + 1) % items.length;
				items[event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : event.key === "ArrowDown" || event.key === "ArrowRight" ? next : previous]?.focus();
			};
			if (view.cards.length === 0) return null;
			return h$1("div", {
				ref: rootRef,
				className: "dsm-models",
				role: "group",
				"aria-label": "模型与推理等级",
				"aria-busy": busy ? true : void 0,
				"data-dsm-model-grid": "",
				onKeyDown
			}, actionError === void 0 ? null : h$1("div", {
				className: "dsm-models__notice",
				role: "alert"
			}, h$1("span", { className: "dsm-models__noticeText" }, actionError)), h$1("div", { className: "dsm-models__grid" }, view.cards.map((card) => h$1(ModelCardItem, {
				key: card.key,
				card,
				showProvider: view.showProviders,
				tabbableKey: view.tabbableKey,
				disabled: busy,
				onChooseModel: chooseModel,
				onChooseLevel: chooseLevel
			}))), team === void 0 ? null : h$1(TeamControl, team));
		}
		// src/model-cards/css.ts
		/**
		* 模型卡片常驻网格的样式。
		*
		* 网格与输入框卡片、模式预设卡片同宽并居中，由输入框上方的 dock 直接
		* 渲染。每个模型一张等宽卡片，模型自己的推理等级放在同一张卡片里；
		* 数量较多时卡片自然换行，面板以外的触发器与弹层不在这份样式里。
		*
		* @module dsh-session-map/model-cards/css
		*/
		/** 模型卡片常驻网格样式表。 */
		const MODEL_CARDS_CSS = `
.dsm-models,
.dsm-models * {
  box-sizing: border-box;
}
.dsm-models {
  width: calc(100% - 32px);
  max-width: var(--dsh-composer-card-max-width, 912px);
  margin: 0 auto;
}
.dsm-models__notice {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 0 0 8px;
  padding: 7px 10px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 11%, transparent);
  color: var(--dsw-alias-state-error-primary);
  font-size: 12px;
  line-height: 18px;
}
.dsm-models__noticeText {
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsm-models__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(168px, 100%), 1fr));
  align-items: stretch;
  gap: 8px;
  min-width: 0;
}
.dsm-models__card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
  min-height: 84px;
  margin: 0;
  padding: 8px 10px 9px;
  border: 1px solid var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));
  border-radius: 14px;
  background: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-label-primary);
  font: inherit;
  text-align: left;
  transition: border-color .16s ease, background .16s ease, box-shadow .16s ease, opacity .16s ease;
}
.dsm-models__card--button {
  appearance: none;
  width: 100%;
  cursor: pointer;
}
@media (hover: hover) {
  .dsm-models__card--button:hover:not([data-selected="true"]):not([aria-disabled="true"]) {
    border-color: var(--dsw-alias-border-l4, var(--dsw-alias-border-l2));
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
.dsm-models__card--button:focus-visible {
  outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));
  outline-offset: 2px;
}
.dsm-models__card[data-selected="true"] {
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 7%, var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2)));
  box-shadow:
    0 0 0 1px var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)),
    0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 12%, transparent);
}
@media (hover: hover) {
  .dsm-models__card[data-selected="true"]:hover {
    border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
    background: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 9%, var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2)));
  }
}
.dsm-models__card[aria-disabled="true"] {
  cursor: default;
  opacity: .62;
}
.dsm-models__cardTop {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 5px;
  min-width: 0;
}
.dsm-models__identity {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.dsm-models__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 5px;
  min-width: 0;
  max-width: 100%;
}
.dsm-models__provider {
  max-width: 100%;
  overflow: hidden;
  color: var(--dsw-alias-label-tertiary);
  font-size: 10.5px;
  line-height: 14px;
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsm-models__modelLine {
  display: block;
  min-width: 0;
}
.dsm-models__modelName {
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.dsm-models__badge {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  min-height: 16px;
  padding: 0 5px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 16%, transparent);
  color: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 72%, var(--dsw-alias-label-primary));
  font-size: 10px;
  line-height: 16px;
  font-weight: 500;
  white-space: nowrap;
}
.dsm-models__checkSlot {
  display: inline-flex;
  flex: 0 0 16px;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  margin-top: -1px;
}
.dsm-models__check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  color: var(--dsw-alias-label-primary-foreground, #fff);
}
.dsm-models__check svg {
  display: block;
}
.dsm-models__levels {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.dsm-models__levelsLabel {
  color: var(--dsw-alias-label-tertiary);
  font-size: 10.5px;
  line-height: 14px;
  font-weight: 500;
}
.dsm-models__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 3px;
  min-width: 0;
}
.dsm-models__chip {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 24px;
  padding: 2px 3px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color .14s ease, background .14s ease, color .14s ease, opacity .14s ease;
}
@media (hover: hover) {
  .dsm-models__chip:hover:not([data-selected="true"]):not([aria-disabled="true"]) {
    border-color: var(--dsw-alias-border-l4, var(--dsw-alias-border-l2));
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}
.dsm-models__chip:focus-visible {
  outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));
  outline-offset: 2px;
}
.dsm-models__chip[data-selected="true"] {
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 20%, transparent);
  color: var(--dsw-alias-label-primary);
}
.dsm-models__chip[aria-disabled="true"] {
  cursor: default;
  opacity: .62;
}
.dsm-models__noLevels {
  margin-top: auto;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11.5px;
  line-height: 17px;
}
.dsm-models__team {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-start;
  gap: 6px 12px;
  margin-top: 8px;
  padding: 0 2px;
  min-width: 0;
}
.dsm-models__teamLabel {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 20px;
  font-weight: 500;
}
.dsm-models__teamActions {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}
.dsm-models__teamButton {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 24px;
  padding: 2px 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color .14s ease, background .14s ease, color .14s ease, opacity .14s ease;
}
@media (hover: hover) {
  .dsm-models__teamButton:hover:not([data-selected="true"]):not([aria-disabled="true"]) {
    border-color: var(--dsw-alias-border-l4, var(--dsw-alias-border-l2));
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}
.dsm-models__teamButton:focus-visible {
  outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));
  outline-offset: 2px;
}
.dsm-models__teamButton[data-selected="true"] {
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 20%, transparent);
  color: var(--dsw-alias-label-primary);
}
.dsm-models__teamButton[aria-disabled="true"] {
  cursor: default;
  opacity: .62;
}
.dsm-models__teamError {
  flex-basis: 100%;
  margin: 0;
  color: var(--dsw-alias-state-error-primary);
  font-size: 11.5px;
  line-height: 17px;
  overflow-wrap: anywhere;
}
.dsm-models__confirm {
  width: min(420px, calc(100vw - 32px));
  max-width: 420px;
  margin: auto;
  padding: 20px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 18px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  box-shadow: var(--dsw-elevation-prominent, 0 18px 48px rgba(0, 0, 0, .34));
  overscroll-behavior: contain;
}
.dsm-models__confirm::backdrop {
  overflow: hidden;
  overscroll-behavior: contain;
  background: rgb(0 0 0 / .45);
}
.dsm-models__confirmTitle {
  margin: 0 0 10px;
  color: var(--dsw-alias-label-primary);
  font-size: 16px;
  line-height: 24px;
  font-weight: 600;
}
.dsm-models__confirmCopy {
  margin: 0 0 8px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12.5px;
  line-height: 19px;
}
.dsm-models__confirmError {
  margin: 8px 0 0;
  color: var(--dsw-alias-state-error-primary);
  font-size: 11.5px;
  line-height: 17px;
  overflow-wrap: anywhere;
}
.dsm-models__confirmActions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 16px;
}
.dsm-models__confirmButton {
  appearance: none;
  min-height: 32px;
  padding: 5px 14px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12.5px;
  line-height: 20px;
  cursor: pointer;
}
.dsm-models__confirmButton:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
}
.dsm-models__confirmButton:focus-visible {
  outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));
  outline-offset: 2px;
}
.dsm-models__confirmButton:disabled {
  opacity: .55;
  cursor: default;
}
.dsm-models__confirmButton--primary {
  border-color: transparent;
  background: var(--dsw-alias-button-primary-fill, var(--dsw-alias-label-primary));
  color: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-label-on-color, #fff));
}
.dsm-models__confirmButton--primary:hover:not(:disabled) {
  background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-button-primary-fill, var(--dsw-alias-label-primary)));
}
@media (max-width: 520px) {
  .dsm-models__grid {
    gap: 6px;
  }
  .dsm-models__card {
    min-height: 82px;
    padding: 8px 9px 9px;
  }
}
@media (pointer: coarse) {
  .dsm-models__chip {
    min-height: 32px;
    padding: 4px 7px;
    font-size: 12px;
  }
  .dsm-models__teamButton {
    min-height: 32px;
    padding: 4px 10px;
    font-size: 12px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .dsm-models__card,
  .dsm-models__chip,
  .dsm-models__teamButton {
    transition: none;
  }
}
`;
		// src/model-cards/index.ts
		/** 常驻模型网格所在的输入框上方插槽。 */
		const MODEL_CARDS_DOCK_SLOT = "conversation.input.dock";
		/** 本条目在 dock 里的稳定 id。 */
		const ENTRY_ID$1 = "session-map-model-cards";
		/** 排在模式预设卡片（order 50）之后，紧贴输入框上方。 */
		const ENTRY_ORDER$1 = 60;
		/** 会话是否允许选择模型：普通会话与可续写子代理允许。 */
		function selectableSession(sessions, sessionId) {
			if (sessions === void 0 || typeof sessions.subagentAddress !== "function") return true;
			try {
				const address = sessions.subagentAddress(sessionId);
				return address === void 0 || address.mode === "continuable";
			} catch {
				return true;
			}
		}
		/**
		* 安装常驻模型卡片网格。
		* @param ctx - 浏览器根上下文。
		*/
		function installModelCards(ctx) {
			if (lookup$1(ctx, "slots") === void 0) return;
			ctx.effect(() => {
				const element = document.createElement("style");
				element.textContent = MODEL_CARDS_CSS;
				document.head.appendChild(element);
				return () => {
					element.remove();
				};
			}, "model-cards: stylesheet");
			ctx.inject(["slots", "modelDirectories"], (scope) => {
				const scopedSlots = lookup$1(scope, "slots");
				const directories = lookup$1(scope, "modelDirectories");
				if (scopedSlots === void 0 || directories === void 0) return;
				const directoryService = directories;
				const locale = lookup$1(scope, "locale");
				const sessions = lookup$1(scope, "sessions");
				const agentTeams = lookup$1(scope, "remote:agentTeams");
				const resolveText = (text) => locale?.resolveText !== void 0 ? locale.resolveText(text) : resolveBadgeTextOf(text, currentLocaleOf(locale));
				const setTeamEnabled = agentTeams === void 0 ? void 0 : async (sessionId, enabled) => {
					const result = await agentTeams.setEnabled(sessionId, enabled);
					if (result.ok) return null;
					return result.error.message ?? result.error.code ?? "保存失败";
				};
				function ModelCardsDockSeat(props) {
					const { sessionId, useSessions, useProjection, useSession } = props;
					if (sessionId === void 0 || useSessions === void 0) return null;
					if (!selectableSession(sessions, sessionId)) return null;
					let directory;
					try {
						directory = directoryService.directoryFor(sessionId);
					} catch {
						return null;
					}
					return react.createElement(ModelCardsDock, {
						sessionId,
						useSessions,
						useProjection,
						useSession,
						directory,
						resolveText,
						setTeamEnabled
					});
				}
				scope.effect(() => scopedSlots.inject(MODEL_CARDS_DOCK_SLOT, () => scopedSlots.register({
					name: MODEL_CARDS_DOCK_SLOT,
					id: ENTRY_ID$1,
					order: ENTRY_ORDER$1
				}, ModelCardsDockSeat)), "model-cards: dock grid");
			});
		}
		// src/mermaid/css.ts
		/**
		* Mermaid 图表预览的样式。
		*
		* 沿用 DSH 的 `--dsw-*` 主题变量，聊天里的按钮在围栏上方一条细工具栏里，右侧栏
		* 文档里的按钮追加进代码块自己的工具栏；图表区域复用代码块底色与圆角。
		*
		* @module dsh-session-map/mermaid/css
		*/
		/** 图表预览相关样式；类名统一 `dsm-mermaid` 前缀。 */
		const MERMAID_CSS = `
.dsm-mermaid__anchor {
  display: none;
}

.dsm-mermaid {
  min-width: 0;
}

.dsm-mermaid__bar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin: 0 0 6px;
}

.dsm-mermaid__toggle {
  box-sizing: border-box;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 24px;
  padding: 2px 10px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: 12px/18px var(--dsw-font-family, system-ui, sans-serif);
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.1s, color 0.1s;
}

.dsm-mermaid__toggle--doc {
  margin-left: 4px;
  min-height: 22px;
  padding: 1px 8px;
  font: inherit;
  font-size: 11px;
  line-height: 18px;
}

.dsm-mermaid__toggle[aria-pressed='true'] {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover);
}

.dsm-mermaid__toggle:disabled {
  opacity: 0.5;
  cursor: default;
}

.dsm-mermaid__toggle:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}

.dsm-mermaid__zoom-controls {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  margin-left: 4px;
}

.dsm-mermaid__zoom-controls[hidden] {
  display: none;
}

.dsm-mermaid__zoom-button {
  box-sizing: border-box;
  min-width: 24px;
  min-height: 24px;
  padding: 2px 6px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: 12px/18px var(--dsw-font-family, system-ui, sans-serif);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.1s, color 0.1s;
}

.dsm-mermaid__zoom-button:disabled {
  opacity: 0.4;
  cursor: default;
}

.dsm-mermaid__zoom-button:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}

.dsm-mermaid__zoom-value {
  min-width: 48px;
}

.dsm-mermaid__zoom-controls--doc {
  margin-left: 2px;
}

.dsm-mermaid__zoom-controls--doc .dsm-mermaid__zoom-button {
  min-height: 22px;
  padding: 1px 6px;
  font: inherit;
  font-size: 11px;
  line-height: 18px;
}

.dsm-mermaid__zoom-controls--doc .dsm-mermaid__zoom-value {
  min-width: 44px;
}

@media (hover: hover) {
  .dsm-mermaid__toggle:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }

  .dsm-mermaid__zoom-button:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}

.dsm-mermaid__zoom {
  margin: 0 auto;
  zoom: var(--dsm-mermaid-zoom, 1);
}

.dsm-mermaid__diagram {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  padding: 16px;
  overflow: auto;
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-markdown-code-block, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
}

.dsm-mermaid__diagram[hidden] {
  display: none;
}

.dsm-mermaid__diagram--doc {
  border-radius: 0 0 var(--dsw-radius-lg, 12px) var(--dsw-radius-lg, 12px);
  background: transparent;
}

.dsm-mermaid__diagram svg {
  display: block;
  max-width: 100%;
  height: auto;
  margin: 0 auto;
}

.dsm-mermaid__status,
.dsm-mermaid__error {
  display: block;
  font: var(--dsw-font-markdown-code-block-small, 12px/18px var(--ds-font-family-code, monospace));
}

.dsm-mermaid__status {
  color: var(--dsw-alias-label-tertiary);
}

.dsm-mermaid__error {
  color: var(--dsw-alias-state-error-primary);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

@media (hover: none), (pointer: coarse) {
  .dsm-mermaid__toggle {
    min-height: 32px;
    padding: 4px 12px;
  }

  .dsm-mermaid__toggle--doc {
    min-height: 28px;
    padding: 2px 10px;
  }

  .dsm-mermaid__zoom-button {
    min-height: 32px;
    padding: 4px 8px;
  }

  .dsm-mermaid__zoom-controls--doc .dsm-mermaid__zoom-button {
    min-height: 28px;
    padding: 2px 8px;
  }
}
`;
		// src/quote-to-chat/source-bridge.ts
		/**
		* 预览已加载源码的**旁路登记**。
		*
		* 引用按钮挂在 `sidebar.right.tab.document.actions`（预览头工具栏），它能拿到
		* 文件绝对路径与输入框动作，却拿不到预览的源码。源码只在正文侧的
		* `sidebar.right.tab.document.action`（渲染器专属控件）里以 `content` 出现。
		*
		* 于是这里注册一个「什么都不画」的旁路组件到后者：它把 `content.text`（已加载
		* 的源码页，从第 1 行开始）写进一张以预览根节点为键的 WeakMap。引用按钮点击时
		* 从同一张表读回源码——两个组件在同一个预览根里，DOM 元素就是共同的身份。
		*
		* 键是预览根（`[data-document-preview]`），所以多个 tab 同时挂载也不会串：
		* 每个 tab 有自己的根节点；tab 卸载时 WeakMap 条目随之可回收。
		*
		* @module dsh-session-map/quote-to-chat/source-bridge
		*/
		/** 预览根节点选择器：产品在 `PreviewFrame` 上写的渲染器 id。 */
		const PREVIEW_ROOT_SELECTOR$2 = "[data-document-preview]";
		/** 每个预览根已加载的源码文本。 */
		const loadedSources = /* @__PURE__ */ new WeakMap();
		/**
		* 从正文 owner props 里取已加载的源码文本。
		* @param content - 文档正文。
		* @returns 源码文本；不是文本形态时为 `undefined`。
		*/
		function textOfContent(content) {
			if (content === null || typeof content !== "object") return void 0;
			const value = content;
			if (value.kind !== "text" || typeof value.text !== "string") return void 0;
			return value.text;
		}
		/**
		* 读一个预览根已加载的源码。
		* @param root - 预览根节点。
		* @returns 源码文本；尚未加载或渲染器不提供时为 `undefined`。
		*/
		function loadedSourceOf(root) {
			if (root === null) return void 0;
			return loadedSources.get(root);
		}
		/**
		* 造旁路组件：注册进 `sidebar.right.tab.document.action` 的每个可引用渲染器 key。
		* @returns 只画一个隐藏锚点的组件。
		*/
		function createSourceBridge() {
			function SourceBridge(props) {
				const anchorRef = react.useRef(null);
				const text = textOfContent(props.content);
				react.useEffect(() => {
					const anchor = anchorRef.current;
					if (anchor === null || text === void 0) return;
					const root = anchor.closest(PREVIEW_ROOT_SELECTOR$2);
					if (root === null) return;
					loadedSources.set(root, text);
					return () => {
						loadedSources.delete(root);
					};
				}, [text]);
				return react.createElement("span", {
					ref: anchorRef,
					className: "dsm-quote__anchor",
					hidden: true
				});
			}
			return SourceBridge;
		}
		// src/mermaid/render.ts
		/** 缓存上限：图表源码通常不多，封顶避免长期会话里无限增长。 */
		const CACHE_LIMIT = 64;
		/** 当前正在加载的 mermaid 模块；失败后清空以便重试。 */
		let mermaidPromise;
		/** 把任意异常转成可展示的一行文本。 */
		function errorMessageOf(error) {
			if (error instanceof Error) return error.message.trim() === "" ? "未知错误" : error.message;
			if (typeof error === "string") return error.trim() === "" ? "未知错误" : error;
			if (error === null || error === void 0) return "未知错误";
			const text = String(error);
			return text === "" ? "未知错误" : text;
		}
		/** 校验懒加载回来的模块确实带有 mermaid 接口。 */
		function asMermaidApi(value) {
			if (value === null || typeof value !== "object") throw new Error("mermaid 模块导出为空");
			const candidate = value;
			if (typeof candidate.initialize !== "function" || typeof candidate.render !== "function") throw new Error("mermaid 模块缺少 initialize / render 接口");
			return candidate;
		}
		/**
		* 加载 mermaid 分块。
		* @returns mermaid 接口；加载失败时清掉缓存，下一次点击可重试。
		*/
		function loadMermaidApi() {
			if (mermaidPromise !== void 0) return mermaidPromise;
			const loading = (async () => {
				if (typeof require !== "function" || typeof require.async !== "function") throw new Error("当前环境没有可用的模块加载器，无法加载 mermaid");
				const loaded = await require.async("./client.mermaid.js");
				return asMermaidApi(loaded !== null && typeof loaded === "object" && "default" in loaded ? loaded.default : loaded);
			})();
			mermaidPromise = loading;
			loading.catch(() => {
				if (mermaidPromise === loading) mermaidPromise = void 0;
			});
			return loading;
		}
		/**
		* 造一个渲染函数；测试可注入假的 mermaid 加载器。
		* @param load - 返回 mermaid 接口的加载函数。
		* @returns `(code, dark) => Promise<svg>`。
		*/
		function createMermaidRenderer(load) {
			const cache = /* @__PURE__ */ new Map();
			let queue = Promise.resolve();
			let sequence = 0;
			const nextId = () => `dsm-mermaid-${++sequence}`;
			const renameId = (diagram) => {
				const id = nextId();
				return diagram.id === id ? diagram.svg : diagram.svg.split(diagram.id).join(id);
			};
			const remember = (key, diagram) => {
				cache.set(key, diagram);
				if (cache.size <= CACHE_LIMIT) return;
				const oldest = cache.keys().next().value;
				if (oldest !== void 0) cache.delete(oldest);
			};
			return (code, dark) => {
				const key = `${dark ? "dark" : "light"}\u0000${code}`;
				const cached = cache.get(key);
				if (cached !== void 0) return Promise.resolve(renameId(cached));
				const run = queue.then(async () => {
					const again = cache.get(key);
					if (again !== void 0) return renameId(again);
					const api = await load();
					api.initialize({
						startOnLoad: false,
						securityLevel: "strict",
						suppressErrorRendering: true,
						theme: dark ? "dark" : "default",
						fontFamily: "system-ui, -apple-system, \"Segoe UI\", sans-serif"
					});
					const id = nextId();
					const result = await api.render(id, code);
					remember(key, {
						svg: result.svg,
						id
					});
					return result.svg;
				});
				queue = run.then(() => void 0, () => void 0);
				return run;
			};
		}
		/** 默认渲染函数：懒加载真实 mermaid。 */
		const renderMermaidDiagram = createMermaidRenderer(loadMermaidApi);
		// src/mermaid/source.ts
		/** 解析一行开头可能带的 Markdown 引用块前缀（`>`，可嵌套）。 */
		function splitBlockquote(line) {
			let text = line;
			let depth = 0;
			for (;;) {
				const match = /^ {0,3}> ?/.exec(text);
				if (match === null) break;
				text = text.slice(match[0].length);
				depth += 1;
			}
			return {
				text,
				depth
			};
		}
		/** 从一行内容里剥掉指定层数的引用块前缀。 */
		function stripBlockquoteDepth(line, depth) {
			let text = line;
			for (let index = 0; index < depth; index++) {
				const match = /^ {0,3}> ?/.exec(text);
				if (match === null) break;
				text = text.slice(match[0].length);
			}
			return text;
		}
		/** 去掉围栏起始缩进所允许的内容缩进（最多 `indent` 个空格）。 */
		function stripIndent(line, indent) {
			let index = 0;
			while (index < indent && line[index] === " ") index += 1;
			return line.slice(index);
		}
		/** 匹配围栏起始行。 */
		function matchFenceOpen(line) {
			const match = /^( {0,3})(`{3,}|~{3,})(.*)$/.exec(line);
			if (match === null) return null;
			const marker = match[2] ?? "";
			const info = match[3] ?? "";
			if (marker.startsWith("`") && info.includes("`")) return null;
			return {
				indent: match[1]?.length ?? 0,
				marker,
				info
			};
		}
		/** 匹配围栏结束行：同种字符、长度不少于起始围栏，且后面只有空白。 */
		function isFenceClose(line, marker) {
			const match = /^( {0,3})(`{3,}|~{3,})[ \t]*$/.exec(line);
			if (match === null) return false;
			const candidate = match[2] ?? "";
			return candidate[0] === marker[0] && candidate.length >= marker.length;
		}
		/**
		* 把 Markdown 源码里的围栏代码块解析出来。
		*
		* 支持反引号与波浪线围栏、最多 3 个空格缩进、`>` 引用块内的围栏，以及未闭合的
		* 围栏（按 CommonMark 一直延伸到文末）。普通段落与行内代码不受影响。
		* @param markdown - Markdown 源码。
		* @returns 按出现顺序排列的围栏代码块。
		*/
		function parseFencedCodeBlocks(markdown) {
			const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
			const blocks = [];
			let index = 0;
			while (index < lines.length) {
				const outer = splitBlockquote(lines[index] ?? "");
				const open = matchFenceOpen(outer.text);
				if (open === null) {
					index += 1;
					continue;
				}
				const body = [];
				index += 1;
				while (index < lines.length) {
					const contentLine = stripBlockquoteDepth(lines[index] ?? "", outer.depth);
					if (isFenceClose(contentLine, open.marker)) {
						index += 1;
						break;
					}
					body.push(stripIndent(contentLine, open.indent));
					index += 1;
				}
				const info = open.info.trim();
				const lang = info === "" ? "" : (info.split(/\s+/)[0] ?? "").toLowerCase();
				blocks.push({
					lang,
					code: body.join("\n")
				});
			}
			return blocks;
		}
		/**
		* 统一代码文本，便于源码与渲染后的 DOM 文本比较。
		* @param code - 原始代码文本。
		* @returns 换行统一为 `\n`，并去掉至多一个结尾换行。
		*/
		function normalizeCodeText(code) {
			const unified = code.replace(/\r\n?/g, "\n");
			return unified.endsWith("\n") ? unified.slice(0, -1) : unified;
		}
		/**
		* 列出文档里所有 Mermaid 围栏的源码。
		* @param markdown - Markdown 源码。
		* @returns 归一化后的 Mermaid 源码列表，按出现顺序排列。
		*/
		function mermaidCodes(markdown) {
			return parseFencedCodeBlocks(markdown).filter((block) => block.lang === "mermaid").map((block) => normalizeCodeText(block.code));
		}
		/**
		* 在渲染出来的代码块里找出与文档中 Mermaid 围栏对应的那些。
		* @param domCodes - 按文档顺序排列的 DOM 代码块文本。
		* @param markdown - 文档 Markdown 源码。
		* @returns 命中的代码块位置、稳定键与源码。
		*/
		function matchMermaidBlocks(domCodes, markdown) {
			const wanted = new Set(mermaidCodes(markdown));
			if (wanted.size === 0) return [];
			const occurrences = /* @__PURE__ */ new Map();
			const matches = [];
			for (let index = 0; index < domCodes.length; index++) {
				const code = normalizeCodeText(domCodes[index] ?? "");
				if (!wanted.has(code)) continue;
				const occurrence = occurrences.get(code) ?? 0;
				occurrences.set(code, occurrence + 1);
				matches.push({
					index,
					key: `${code}\u0000${occurrence}`,
					code
				});
			}
			return matches;
		}
		// src/mermaid/theme.ts
		/**
		* 跟随 DSH 的明暗主题。
		*
		* DSH 的主题展示层通过 `body[data-ds-dark-theme]` 切换暗色变量，并在系统主题变化
		* 时更新它。Mermaid 画出来的 SVG 颜色是写死在图里的，没法靠 CSS 变量自动换色，
		* 因此这里读出当前明暗，并在属性或系统主题变化时通知调用方重画。
		*
		* @module dsh-session-map/mermaid/theme
		*/
		/**
		* 读出文档当前的明暗主题。
		* @param doc - 文档对象。
		* @returns 暗色为 `true`。
		*/
		function currentDarkScheme(doc) {
			if (doc.body?.hasAttribute("data-ds-dark-theme") === true) return true;
			if (doc.documentElement?.getAttribute("data-theme") === "dark") return true;
			const view = doc.defaultView;
			return view !== null && typeof view.matchMedia === "function" && view.matchMedia("(prefers-color-scheme: dark)").matches;
		}
		/**
		* 监听明暗主题变化。
		* @param doc - 文档对象。
		* @param onChange - 主题真正变化时收到新的明暗值。
		* @returns 取消监听的函数。
		*/
		function observeDarkScheme(doc, onChange) {
			let last = currentDarkScheme(doc);
			const notify = () => {
				const next = currentDarkScheme(doc);
				if (next === last) return;
				last = next;
				onChange(next);
			};
			const observer = typeof MutationObserver === "function" ? new MutationObserver(notify) : null;
			const body = doc.body;
			if (observer !== null && body !== null) observer.observe(body, {
				attributes: true,
				attributeFilter: ["data-ds-dark-theme"]
			});
			const root = doc.documentElement;
			if (observer !== null && root !== null && root !== body) observer.observe(root, {
				attributes: true,
				attributeFilter: ["data-theme", "class"]
			});
			const media = doc.defaultView?.matchMedia?.("(prefers-color-scheme: dark)");
			media?.addEventListener("change", notify);
			return () => {
				observer?.disconnect();
				media?.removeEventListener("change", notify);
			};
		}
		/**
		* React 侧读取当前明暗主题的钩子；主题切换时触发重渲染。
		* @returns 暗色为 `true`。
		*/
		function useDarkScheme() {
			const [dark, setDark] = react.useState(() => typeof document === "undefined" ? false : currentDarkScheme(document));
			react.useEffect(() => {
				if (typeof document === "undefined") return void 0;
				return observeDarkScheme(document, setDark);
			}, []);
			return dark;
		}
		// src/mermaid/zoom.ts
		/**
		* 图表缩放的共享常量与文档侧控件。
		*
		* 聊天里的缩放控件是 React 组件（见 `fence.ts`），右侧栏文档里是直接挂进代码块
		* 工具栏的 DOM 节点；两边共用同一套范围、步长与百分比文案，避免两个入口的缩放
		* 行为不一致。
		*
		* @module dsh-session-map/mermaid/zoom
		*/
		/** 最小缩放比例。 */
		const MERMAID_MIN_ZOOM = .5;
		/** 每次点击的缩放步长。 */
		const MERMAID_ZOOM_STEP = .25;
		/**
		* 把缩放比例收进允许范围，并抹掉浮点累加误差。
		* @param value - 目标缩放比例。
		* @returns 落在 [0.5, 3] 内的缩放比例。
		*/
		function clampMermaidZoom(value) {
			if (!Number.isFinite(value)) return 1;
			const rounded = Math.round(value * 100) / 100;
			return Math.min(3, Math.max(MERMAID_MIN_ZOOM, rounded));
		}
		/**
		* 把缩放比例格式化成按钮上显示的百分比。
		* @param zoom - 缩放比例。
		* @returns 例如 `100%`。
		*/
		function mermaidZoomLabel(zoom) {
			return `${Math.round(zoom * 100)}%`;
		}
		/**
		* 把缩放层的基准宽度设成「图表自然宽度与容器可用宽度里较小的那个」。
		*
		* CSS `zoom` 会连同布局尺寸一起缩放，但前提是缩放层有一个明确的宽度：如果它只是
		* `width: 100%`，缩放后仍然填满容器，看起来不会变大。这里从 SVG 的 `viewBox` 取
		* 自然宽度，按容器当前可用宽度封顶，再把缩放层宽度固定成像素值；之后改 `zoom`
		* 就能真正放大并让容器出现滚动条。
		* @param diagram - 图表容器（`.dsm-mermaid__diagram`）。
		* @param layer - 包裹 SVG 的缩放层（`.dsm-mermaid__zoom`）。
		*/
		function fitMermaidZoomLayer(diagram, layer) {
			const svg = layer.querySelector("svg");
			if (svg === null) return;
			const computed = diagram.ownerDocument.defaultView?.getComputedStyle(diagram);
			const padding = computed === void 0 ? 0 : (Number.parseFloat(computed.paddingLeft) || 0) + (Number.parseFloat(computed.paddingRight) || 0);
			const available = Math.max(0, diagram.clientWidth - padding);
			const viewBox = svg.viewBox?.baseVal;
			let natural = viewBox !== void 0 && viewBox.width > 0 ? viewBox.width : 0;
			if (natural <= 0) {
				const widthAttribute = Number.parseFloat(svg.getAttribute("width") ?? "");
				if (Number.isFinite(widthAttribute) && widthAttribute > 0) natural = widthAttribute;
			}
			if (natural <= 0) natural = available;
			const base = available > 0 ? Math.min(available, natural) : natural;
			if (base > 0) layer.style.width = `${base}px`;
		}
		/**
		* 造一组文档侧缩放按钮：`−`、当前百分比（点击重置为 100%）、`+`。
		* @param doc - 文档对象。
		* @param onChange - 用户点击后得到的新缩放比例（已收进允许范围）。
		* @returns 控件组与同步方法。
		*/
		function createMermaidZoomControls(doc, onChange) {
			let current = 1;
			const group = doc.createElement("span");
			group.className = "dsm-mermaid__zoom-controls dsm-mermaid__zoom-controls--doc";
			group.setAttribute("role", "group");
			group.setAttribute("aria-label", "图表缩放");
			const makeButton = (label, text, extraClass) => {
				const button = doc.createElement("button");
				button.type = "button";
				button.className = `dsm-mermaid__zoom-button ${extraClass}`.trim();
				button.setAttribute("aria-label", label);
				button.title = label;
				button.textContent = text;
				group.appendChild(button);
				return button;
			};
			const zoomOut = makeButton("缩小图表", "−", "dsm-mermaid__zoom-out");
			const zoomValue = makeButton("重置缩放", "100%", "dsm-mermaid__zoom-value");
			const zoomIn = makeButton("放大图表", "+", "dsm-mermaid__zoom-in");
			zoomOut.addEventListener("click", () => {
				onChange(clampMermaidZoom(current - MERMAID_ZOOM_STEP));
			});
			zoomIn.addEventListener("click", () => {
				onChange(clampMermaidZoom(current + MERMAID_ZOOM_STEP));
			});
			zoomValue.addEventListener("click", () => {
				onChange(1);
			});
			const update = (zoom) => {
				current = clampMermaidZoom(zoom);
				zoomValue.textContent = mermaidZoomLabel(current);
				zoomOut.disabled = current <= MERMAID_MIN_ZOOM;
				zoomIn.disabled = current >= 3;
			};
			update(1);
			return {
				element: group,
				update
			};
		}
		// src/mermaid/document.ts
		/**
		* 右侧栏 Markdown 文档里的 Mermaid 图表预览。
		*
		* 文档预览包渲染 Markdown 时没有把围栏交给插件的机会（`MarkdownText` 没有
		* `renderCode` 委托），所以这里挂到文档预览头部的 `sidebar.right.tab.document.actions`
		* 列表插槽（与「引用到对话」同一个列表，不会和 keyed 的渲染器旁路抢键）：组件只画
		* 一个隐藏锚点，从「引用到对话」已经登记好的源码旁路里读回当前预览的 Markdown
		* 源码，在预览正文里按源码匹配出 Mermaid 代码块，把「图表预览」按钮追加进代码块
		* 工具栏，并把渲染结果放在代码块卡片内部；切到图表时只隐藏代码正文，标题栏和
		* 按钮保持可见。
		*
		* DOM 由产品管理，React 重渲染可能把追加的节点移走，因此用 MutationObserver 重新
		* 扫描；切换状态按「源码 + 出现序号」记在组件 ref 里，重扫描后仍然保留。
		*
		* @module dsh-session-map/mermaid/document
		*/
		/** 预览根节点选择器：产品在 `PreviewFrame` 上写的渲染器 id。 */
		const PREVIEW_ROOT_SELECTOR$1 = "[data-document-preview]";
		/** 预览正文标记。 */
		const PREVIEW_BODY_SELECTOR$1 = "[data-textpreview-body]";
		/** 产品代码块根节点的稳定类名（`CodeBlock` 固定加上的 `md-code-block`）。 */
		const CODE_BLOCK_SELECTOR = ".md-code-block";
		/** 代码块正文容器。 */
		const CODE_CONTENT_SELECTOR$1 = "[data-code-block-content]";
		/** 代码块标题栏（含语言与复制/换行按钮）。 */
		const BANNER_SELECTOR = "[data-code-block-banner]";
		/** 源码旁路尚未写入时的重试间隔与上限。 */
		const SOURCE_RETRY_MS = 30;
		const SOURCE_RETRY_LIMIT = 100;
		/**
		* 造文档预览的 Mermaid 装饰组件。
		* @returns 可注册进 `sidebar.right.tab.document.actions` 的组件。
		*/
		function createDocumentMermaidDecorator() {
			function DocumentMermaidDecorator() {
				const anchorRef = react.useRef(null);
				const viewsRef = react.useRef(/* @__PURE__ */ new Map());
				const zoomsRef = react.useRef(/* @__PURE__ */ new Map());
				react.useEffect(() => {
					const anchor = anchorRef.current;
					if (anchor === null) return void 0;
					const doc = anchor.ownerDocument;
					const root = anchor.closest(PREVIEW_ROOT_SELECTOR$1);
					const body = root?.querySelector(PREVIEW_BODY_SELECTOR$1);
					if (!(root instanceof HTMLElement) || !(body instanceof HTMLElement)) return void 0;
					const views = viewsRef.current;
					const zooms = zoomsRef.current;
					let decorations = [];
					let disposed = false;
					let scheduled = false;
					let retryTimer = null;
					let retries = 0;
					let dark = currentDarkScheme(doc);
					const resizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver((entries) => {
						for (const entry of entries) {
							const diagram = entry.target;
							if (!(diagram instanceof HTMLElement)) continue;
							const layer = diagram.querySelector(".dsm-mermaid__zoom");
							if (layer !== null) fitMermaidZoomLayer(diagram, layer);
						}
					}) : null;
					const renderDiagram = (decoration) => {
						const token = ++decoration.token;
						const diagram = decoration.diagram;
						const status = doc.createElement("span");
						status.className = "dsm-mermaid__status";
						status.textContent = "正在渲染图表…";
						diagram.replaceChildren(status);
						renderMermaidDiagram(decoration.code, dark).then((svg) => {
							if (disposed || token !== decoration.token || decoration.view !== "diagram" || !decoration.block.isConnected) return;
							const layer = doc.createElement("div");
							layer.className = "dsm-mermaid__zoom";
							layer.style.setProperty("--dsm-mermaid-zoom", String(decoration.zoom));
							layer.innerHTML = svg;
							diagram.replaceChildren(layer);
							fitMermaidZoomLayer(diagram, layer);
						}, (error) => {
							if (disposed || token !== decoration.token || decoration.view !== "diagram" || !decoration.block.isConnected) return;
							const failure = doc.createElement("span");
							failure.className = "dsm-mermaid__error";
							failure.setAttribute("role", "alert");
							failure.textContent = `图表渲染失败：${errorMessageOf(error)}`;
							diagram.replaceChildren(failure);
						});
					};
					const applyView = (decoration) => {
						const showDiagram = decoration.view === "diagram";
						decoration.button.textContent = showDiagram ? "查看源码" : "图表预览";
						decoration.button.setAttribute("aria-pressed", showDiagram ? "true" : "false");
						decoration.button.title = showDiagram ? "查看 Mermaid 源码" : "以图表形式预览 Mermaid";
						if (decoration.content !== null) decoration.content.style.display = showDiagram ? "none" : "";
						decoration.diagram.hidden = !showDiagram;
						decoration.zoomControls.element.hidden = !showDiagram;
						if (showDiagram) {
							applyZoom(decoration);
							renderDiagram(decoration);
						} else {
							decoration.token += 1;
							decoration.diagram.replaceChildren();
						}
					};
					const applyZoom = (decoration) => {
						const layer = decoration.diagram.querySelector(".dsm-mermaid__zoom");
						if (layer !== null) layer.style.setProperty("--dsm-mermaid-zoom", String(decoration.zoom));
						decoration.zoomControls.update(decoration.zoom);
					};
					const removeDecoration = (decoration) => {
						decoration.token += 1;
						decoration.button.remove();
						decoration.zoomControls.element.remove();
						resizeObserver?.unobserve(decoration.diagram);
						decoration.diagram.remove();
						if (decoration.content !== null) decoration.content.style.display = "";
					};
					const decorate = (block, key, code) => {
						const banner = block.querySelector(BANNER_SELECTOR);
						if (!(banner instanceof HTMLElement)) return null;
						const content = block.querySelector(CODE_CONTENT_SELECTOR$1);
						const contentElement = content instanceof HTMLElement ? content : null;
						const button = doc.createElement("button");
						button.type = "button";
						button.className = "dsm-mermaid__toggle dsm-mermaid__toggle--doc";
						button.setAttribute("data-dsm-mermaid-toggle", "");
						const actions = banner.lastElementChild;
						const host = actions instanceof HTMLElement && actions !== banner ? actions : banner;
						host.appendChild(button);
						const zoomControls = createMermaidZoomControls(doc, (next) => {
							decoration.zoom = next;
							zooms.set(key, next);
							applyZoom(decoration);
						});
						host.appendChild(zoomControls.element);
						const diagram = doc.createElement("div");
						diagram.className = "dsm-mermaid__diagram dsm-mermaid__diagram--doc";
						diagram.setAttribute("data-dsm-mermaid-diagram", "");
						diagram.hidden = true;
						block.appendChild(diagram);
						resizeObserver?.observe(diagram);
						const decoration = {
							block,
							key,
							code,
							button,
							diagram,
							zoomControls,
							content: contentElement,
							view: views.get(key) ?? "source",
							zoom: zooms.get(key) ?? 1,
							token: 0
						};
						button.addEventListener("click", () => {
							decoration.view = decoration.view === "source" ? "diagram" : "source";
							views.set(decoration.key, decoration.view);
							applyView(decoration);
						});
						applyView(decoration);
						return decoration;
					};
					const scheduleRetry = () => {
						if (disposed || retryTimer !== null || retries >= SOURCE_RETRY_LIMIT) return;
						retries += 1;
						retryTimer = setTimeout(() => {
							retryTimer = null;
							scan();
						}, SOURCE_RETRY_MS);
					};
					const scan = () => {
						if (disposed) return;
						const text = loadedSourceOf(root);
						if (text === void 0 || text === "") {
							scheduleRetry();
							return;
						}
						retries = SOURCE_RETRY_LIMIT;
						const blocks = Array.from(body.querySelectorAll(CODE_BLOCK_SELECTOR));
						const matched = matchMermaidBlocks(blocks.map((block) => normalizeCodeText(block.querySelector(CODE_CONTENT_SELECTOR$1)?.textContent ?? "")), text);
						const existingByBlock = new Map(decorations.map((decoration) => [decoration.block, decoration]));
						const next = [];
						for (const match of matched) {
							const block = blocks[match.index];
							if (block === void 0) continue;
							const content = block.querySelector(CODE_CONTENT_SELECTOR$1);
							const contentElement = content instanceof HTMLElement ? content : null;
							const existing = existingByBlock.get(block);
							if (existing !== void 0 && existing.key === match.key && existing.content === contentElement && existing.button.isConnected && existing.diagram.isConnected) {
								next.push(existing);
								existingByBlock.delete(block);
								continue;
							}
							if (existing !== void 0) {
								removeDecoration(existing);
								existingByBlock.delete(block);
							}
							const created = decorate(block, match.key, match.code);
							if (created !== null) next.push(created);
						}
						for (const leftover of existingByBlock.values()) removeDecoration(leftover);
						decorations = next;
					};
					const scheduleScan = () => {
						if (scheduled || disposed) return;
						scheduled = true;
						queueMicrotask(() => {
							scheduled = false;
							scan();
						});
					};
					const mutationObserver = new MutationObserver(scheduleScan);
					mutationObserver.observe(body, {
						childList: true,
						subtree: true,
						characterData: true
					});
					const stopTheme = observeDarkScheme(doc, (next) => {
						dark = next;
						for (const decoration of decorations) if (decoration.view === "diagram") renderDiagram(decoration);
					});
					scan();
					return () => {
						disposed = true;
						mutationObserver.disconnect();
						resizeObserver?.disconnect();
						stopTheme();
						if (retryTimer !== null) clearTimeout(retryTimer);
						for (const decoration of decorations) removeDecoration(decoration);
						decorations = [];
					};
				}, []);
				return react.createElement("span", {
					ref: anchorRef,
					className: "dsm-mermaid__anchor",
					hidden: true
				});
			}
			return DocumentMermaidDecorator;
		}
		// src/mermaid/fence.ts
		/**
		* 聊天回复里的 Mermaid 围栏层。
		*
		* 注册到产品的 `conversation.chat.markdown.fence` 槽位（key 为 `mermaid`）。默认
		* 显示原来的代码块，并在上方给一个「图表预览」按钮；点击后懒加载 mermaid，把
		* 代码块换成渲染好的 SVG，按钮变成「查看源码」。消息还在流式生成时不提供预览，
		* 避免把半截语法当成错误图渲染出来。
		*
		* @module dsh-session-map/mermaid/fence
		*/
		/**
		* 造聊天围栏层组件。
		* @returns 可注册进 `conversation.chat.markdown.fence` 的组件。
		*/
		function createMermaidFenceLayer() {
			function MermaidFenceLayer(props) {
				const { code, streaming = false, children } = props;
				const [view, setView] = react.useState("source");
				const [state, setState] = react.useState({ status: "idle" });
				const [zoom, setZoom] = react.useState(1);
				const diagramRef = react.useRef(null);
				const dark = useDarkScheme();
				react.useEffect(() => {
					setView("source");
					setState({ status: "idle" });
					setZoom(1);
				}, [code]);
				react.useEffect(() => {
					if (view !== "diagram" || streaming) return void 0;
					let cancelled = false;
					setState({ status: "loading" });
					renderMermaidDiagram(code, dark).then((svg) => {
						if (!cancelled) setState({
							status: "ready",
							svg
						});
					}, (error) => {
						if (!cancelled) setState({
							status: "error",
							message: errorMessageOf(error)
						});
					});
					return () => {
						cancelled = true;
					};
				}, [
					view,
					streaming,
					code,
					dark
				]);
				const showingDiagram = view === "diagram" && !streaming;
				const readySvg = state.status === "ready" ? state.svg : "";
				react.useEffect(() => {
					if (!showingDiagram || readySvg === "") return void 0;
					const diagram = diagramRef.current;
					if (diagram === null) return void 0;
					const layer = diagram.querySelector(".dsm-mermaid__zoom");
					if (layer === null) return void 0;
					const update = () => {
						fitMermaidZoomLayer(diagram, layer);
					};
					update();
					if (typeof ResizeObserver === "function") {
						const observer = new ResizeObserver(update);
						observer.observe(diagram);
						return () => {
							observer.disconnect();
						};
					}
				}, [showingDiagram, readySvg]);
				const toggle = () => {
					setView((current) => current === "source" ? "diagram" : "source");
				};
				let body;
				if (!showingDiagram) body = children;
				else if (state.status === "ready") body = react.createElement("div", {
					ref: diagramRef,
					className: "dsm-mermaid__diagram",
					"data-dsm-mermaid-diagram": ""
				}, react.createElement("div", {
					className: "dsm-mermaid__zoom",
					style: { "--dsm-mermaid-zoom": String(zoom) },
					dangerouslySetInnerHTML: { __html: state.svg }
				}));
				else if (state.status === "error") body = react.createElement("div", {
					className: "dsm-mermaid__diagram",
					"data-dsm-mermaid-diagram": "",
					role: "alert"
				}, react.createElement("span", { className: "dsm-mermaid__error" }, `图表渲染失败：${state.message}`));
				else body = react.createElement("div", {
					className: "dsm-mermaid__diagram",
					"data-dsm-mermaid-diagram": "",
					role: "status"
				}, react.createElement("span", { className: "dsm-mermaid__status" }, "正在渲染图表…"));
				const zoomButton = (label, text, disabled, onClick, extraClass) => react.createElement("button", {
					type: "button",
					className: `dsm-mermaid__zoom-button ${extraClass}`,
					"aria-label": label,
					title: label,
					disabled,
					onClick
				}, text);
				const zoomControls = showingDiagram ? react.createElement("span", {
					className: "dsm-mermaid__zoom-controls",
					role: "group",
					"aria-label": "图表缩放"
				}, zoomButton("缩小图表", "−", zoom <= MERMAID_MIN_ZOOM, () => {
					setZoom((current) => clampMermaidZoom(current - MERMAID_ZOOM_STEP));
				}, "dsm-mermaid__zoom-out"), zoomButton("重置缩放", mermaidZoomLabel(zoom), false, () => {
					setZoom(1);
				}, "dsm-mermaid__zoom-value"), zoomButton("放大图表", "+", zoom >= 3, () => {
					setZoom((current) => clampMermaidZoom(current + MERMAID_ZOOM_STEP));
				}, "dsm-mermaid__zoom-in")) : null;
				return react.createElement("div", {
					className: "dsm-mermaid",
					"data-dsm-mermaid": ""
				}, react.createElement("div", { className: "dsm-mermaid__bar" }, zoomControls, react.createElement("button", {
					type: "button",
					className: "dsm-mermaid__toggle",
					disabled: streaming,
					"aria-pressed": showingDiagram ? "true" : "false",
					title: streaming ? "生成完成后可预览图表" : showingDiagram ? "查看 Mermaid 源码" : "以图表形式预览 Mermaid",
					onClick: toggle
				}, showingDiagram ? "查看源码" : "图表预览")), body);
			}
			return MermaidFenceLayer;
		}
		// src/mermaid/index.ts
		/** 聊天 Markdown 围栏的语言层槽位。 */
		const FENCE_SLOT = "conversation.chat.markdown.fence";
		/** 本层对应的语言键（产品会把围栏语言转小写）。 */
		const FENCE_KEY = "mermaid";
		/** 文档预览头部的动作列表插槽（与「引用到对话」同一个列表，不抢 keyed 键）。 */
		const DOCUMENT_ACTIONS_SLOT = "sidebar.right.tab.document.actions";
		/** 本条目在文档工具栏里的稳定 id。 */
		const DOCUMENT_ENTRY_ID = "session-map-mermaid-document";
		/** 排在「引用到对话」之后、其它动作之前。 */
		const DOCUMENT_ENTRY_ORDER = 35;
		/**
		* 安装 Mermaid 图表预览。
		* @param ctx - 浏览器根上下文。
		*/
		function installMermaid(ctx) {
			const slots = lookup$1(ctx, "slots");
			if (slots === void 0) return;
			ctx.effect(() => {
				const element = document.createElement("style");
				element.textContent = MERMAID_CSS;
				document.head.appendChild(element);
				return () => {
					element.remove();
				};
			}, "mermaid: stylesheet");
			const MermaidFenceLayer = createMermaidFenceLayer();
			ctx.effect(() => slots.inject(FENCE_SLOT, () => slots.register({
				name: FENCE_SLOT,
				key: FENCE_KEY,
				id: "session-map-mermaid-fence"
			}, MermaidFenceLayer)), "mermaid: chat fence");
			const DocumentMermaidDecorator = createDocumentMermaidDecorator();
			ctx.effect(() => slots.inject(DOCUMENT_ACTIONS_SLOT, () => slots.register({
				name: DOCUMENT_ACTIONS_SLOT,
				id: DOCUMENT_ENTRY_ID,
				order: DOCUMENT_ENTRY_ORDER
			}, DocumentMermaidDecorator)), "mermaid: document decorator");
		}
		// src/git-workspace/client.ts
		/** Browser-local key holding the last parent directory the user chose. */
		const PARENT_DIRECTORY_KEY = "dsh.git-workspace.parentDir";
		/** Route family shared with the Host half. */
		const ROUTE$2 = "/plugin-git-workspace";
		/** Chinese copy for the stable Host failure codes. */
		const FAILURE_COPY = {
			"invalid-url": "仓库地址无效，请检查后重试。",
			"unsupported-url": "地址格式不受支持：请使用 https / ssh / git / file 地址，或 git@host:path 形式。",
			"invalid-directory": "存放目录无效：请选择一个绝对路径目录。",
			"git-not-found": "没有找到 git 可执行文件，请先安装 git。",
			"parent-missing": "存放目录不存在或不可写，请重新选择。",
			"target-exists": "目标目录已存在，请换一个存放目录，或先移走旧目录。",
			authentication: "Git 认证失败：请先在终端配置 SSH key 或 git 凭据；本页面不接收密码。",
			"not-found": "仓库不存在，或当前账号无权访问。",
			network: "无法连接仓库所在的服务器，请检查网络后重试。",
			timeout: "克隆超时，请检查网络，或打开浅克隆后重试。",
			busy: "已有克隆任务正在进行，请稍候再试。",
			"workspace-failed": "仓库已克隆成功，但添加工作区失败。",
			"clone-failed": "克隆失败，请查看下方 git 输出。",
			"invalid-request": "请求内容无效，请刷新页面后重试。",
			"unsupported-media-type": "请求格式不被接受，请刷新页面后重试。",
			"picker-failed": "打开目录选择器失败。",
			forbidden: "这个页面只允许从本机操作；当前连接来自其他机器，已拒绝。",
			internal: "Host 内部错误，请重试；持续失败时可查看 DSH 日志。",
			"bad-response": "Host 返回了无法解析的响应，请刷新页面后重试。"
		};
		/** One read of a browser-local preference. */
		function readStored$1(key) {
			if (typeof localStorage === "undefined") return void 0;
			try {
				const value = localStorage.getItem(key);
				return value === null ? void 0 : value;
			} catch {
				return;
			}
		}
		/** One write of a browser-local preference; denial is not an error. */
		function writeStored$1(key, value) {
			if (typeof localStorage === "undefined") return;
			try {
				localStorage.setItem(key, value);
			} catch {}
		}
		/** Whether an unknown thrown value is the abort of a page-owned request. */
		function isAbortError$3(error) {
			return typeof error === "object" && error !== null && error.name === "AbortError";
		}
		/** Printable text for an unknown thrown value. */
		function errorText$3(error) {
			if (error instanceof Error) return error.message;
			if (typeof error === "string") return error;
			return String(error);
		}
		/**
		* Fetch one Host route on the page's own origin.
		* @param path - route path under this plugin's prefix.
		* @param request - method and optional JSON body.
		* @returns the HTTP status and decoded body.
		*/
		async function requestHost(path, request, signal) {
			const init = {
				method: request.method,
				cache: "no-store"
			};
			if (signal !== void 0) init.signal = signal;
			if (request.method === "POST") {
				init.headers = { "content-type": "application/json" };
				if (request.body !== void 0) init.body = JSON.stringify(request.body);
			}
			const response = await fetch(new URL(path, document.baseURI), init);
			const text = await response.text();
			if (text === "") return {
				status: response.status,
				body: void 0
			};
			try {
				return {
					status: response.status,
					body: JSON.parse(text)
				};
			} catch {
				return {
					status: response.status,
					body: void 0
				};
			}
		}
		/**
		* Build the page runtime over the live client context.
		*
		* Services are read lazily on use: the directory picker belongs to a separate
		* plugin bundle that may compose after this one.
		* @param ctx - browser root context.
		* @returns the runtime the Settings page calls.
		*/
		function createGitWorkspaceRuntime(ctx) {
			const locator = ctx;
			return {
				async pickDirectory() {
					const uiWorkspace = locator.get("uiWorkspace");
					if (uiWorkspace === void 0 || typeof uiWorkspace.pickDirectory !== "function") throw new Error("目录选择服务不可用");
					return await uiWorkspace.pickDirectory();
				},
				async loadState(signal) {
					const response = await requestHost(`${ROUTE$2}/state`, { method: "GET" }, signal);
					const envelope = response.body;
					if (response.status !== 200 || envelope?.ok !== true) throw new Error(`Host 状态读取失败（HTTP ${response.status}）`);
					return {
						gitAvailable: envelope.git?.available === true,
						defaultParentDir: typeof envelope.defaultParentDir === "string" ? envelope.defaultParentDir : null
					};
				},
				async clone(input, signal) {
					const response = await requestHost(`${ROUTE$2}/clone`, {
						method: "POST",
						body: input
					}, signal);
					const envelope = response.body;
					if (envelope?.ok === true) {
						const workspace = envelope.workspace;
						if (workspace === void 0) return {
							ok: false,
							error: {
								code: "bad-response",
								message: "the Host returned no workspace"
							}
						};
						return {
							ok: true,
							workspace: {
								id: workspace.id,
								path: workspace.path,
								title: workspace.title
							}
						};
					}
					const failure = envelope?.error;
					return {
						ok: false,
						error: {
							code: typeof failure?.code === "string" ? failure.code : "clone-failed",
							message: typeof failure?.message === "string" ? failure.message : `HTTP ${response.status}`,
							...typeof failure?.detail === "string" ? { detail: failure.detail } : {}
						}
					};
				}
			};
		}
		/**
		* Build the Settings section body.
		* @param runtime - Host and browser capabilities.
		* @returns a slot component rendering the clone form.
		*/
		function createGitWorkspaceSettings(runtime) {
			return function GitWorkspaceSettings() {
				const [url, setUrl] = react.useState("");
				const [parentDir, setParentDir] = react.useState(() => readStored$1(PARENT_DIRECTORY_KEY) ?? "");
				const [shallow, setShallow] = react.useState(false);
				const [gitAvailable, setGitAvailable] = react.useState(null);
				const [cloning, setCloning] = react.useState(false);
				const [failure, setFailure] = react.useState(null);
				const [added, setAdded] = react.useState(null);
				const inFlight = react.useRef(null);
				react.useEffect(() => {
					const controller = new AbortController();
					let cancelled = false;
					runtime.loadState(controller.signal).then((state) => {
						if (cancelled) return;
						setGitAvailable(state.gitAvailable);
						setParentDir((previous) => previous === "" ? state.defaultParentDir ?? "" : previous);
					}).catch((error) => {
						if (cancelled || isAbortError$3(error)) return;
						setGitAvailable(null);
						setFailure({
							code: "state-unavailable",
							message: `无法连接 Host：${errorText$3(error)}`
						});
					});
					return () => {
						cancelled = true;
						controller.abort();
					};
				}, []);
				react.useEffect(() => () => {
					inFlight.current?.abort();
				}, []);
				const updateParentDir = (next) => {
					setParentDir(next);
					setFailure(null);
					setAdded(null);
					writeStored$1(PARENT_DIRECTORY_KEY, next);
				};
				const chooseDirectory = async () => {
					setFailure(null);
					try {
						const picked = await runtime.pickDirectory();
						if (picked !== null) updateParentDir(picked);
					} catch (error) {
						setFailure({
							code: "picker-failed",
							message: FAILURE_COPY["picker-failed"] ?? errorText$3(error)
						});
					}
				};
				const submit = async (event) => {
					event.preventDefault();
					if (cloning) return;
					const trimmedUrl = url.trim();
					const trimmedParent = parentDir.trim();
					if (trimmedUrl === "") {
						setFailure({
							code: "invalid-url",
							message: "请先填写 Git 仓库地址。"
						});
						return;
					}
					if (trimmedParent === "") {
						setFailure({
							code: "invalid-directory",
							message: "请先选择存放目录。"
						});
						return;
					}
					setCloning(true);
					setFailure(null);
					setAdded(null);
					const controller = new AbortController();
					inFlight.current = controller;
					try {
						const result = await runtime.clone({
							url: trimmedUrl,
							parentDir: trimmedParent,
							shallow
						}, controller.signal);
						if (result.ok) {
							setAdded({
								title: result.workspace.title,
								path: result.workspace.path
							});
							writeStored$1(PARENT_DIRECTORY_KEY, trimmedParent);
						} else setFailure({
							code: result.error.code,
							message: FAILURE_COPY[result.error.code] ?? `克隆失败：${result.error.message}`,
							...result.error.detail === void 0 ? {} : { detail: result.error.detail }
						});
					} catch (error) {
						if (!isAbortError$3(error)) setFailure({
							code: "network",
							message: `请求 Host 失败：${errorText$3(error)}`
						});
					} finally {
						inFlight.current = null;
						setCloning(false);
					}
				};
				const toggleShallow = () => {
					setShallow((previous) => !previous);
				};
				return react.createElement("div", { className: "gw-page" }, react.createElement("style", null, CSS$1), react.createElement("div", { className: "gw-inner" }, react.createElement("header", { className: "gw-head" }, react.createElement("h1", { className: "gw-title" }, "从 Git 克隆工作区"), react.createElement("p", { className: "gw-desc" }, "填写仓库地址并选择存放目录。克隆完成后，这个目录会自动添加为 DSH 工作区。")), gitAvailable === false ? react.createElement("div", {
					className: "gw-status gw-status--warn",
					role: "status"
				}, react.createElement("div", { className: "gw-statusTitle" }, "没有检测到 git"), react.createElement("div", null, "请先安装 git 后可再回来克隆；本机已安装却仍看到这条提示时，刷新页面重试。")) : null, react.createElement("form", {
					className: "gw-form",
					onSubmit: submit,
					"aria-busy": cloning
				}, react.createElement("div", { className: "gw-field" }, react.createElement("label", {
					className: "gw-label",
					htmlFor: "gw-url"
				}, "仓库地址"), react.createElement("input", {
					id: "gw-url",
					className: "gw-input",
					type: "text",
					inputMode: "url",
					autoComplete: "off",
					spellCheck: false,
					placeholder: "https://github.com/owner/repo.git",
					value: url,
					disabled: cloning,
					onChange: (event) => {
						setUrl(event.currentTarget.value);
						setFailure(null);
						setAdded(null);
					}
				}), react.createElement("p", { className: "gw-hint" }, "支持 https、ssh、git、file 地址，或 git@host:path 形式。私有仓库请先在终端配置好凭据。")), react.createElement("div", { className: "gw-field" }, react.createElement("label", {
					className: "gw-label",
					htmlFor: "gw-parent"
				}, "存放目录"), react.createElement("div", { className: "gw-dirRow" }, react.createElement("input", {
					id: "gw-parent",
					className: "gw-input",
					type: "text",
					autoComplete: "off",
					spellCheck: false,
					placeholder: "例如 /Users/you/Developer/projects",
					value: parentDir,
					disabled: cloning,
					onChange: (event) => updateParentDir(event.currentTarget.value)
				}), react.createElement("button", {
					type: "button",
					className: "gw-btn",
					onClick: chooseDirectory,
					disabled: cloning
				}, "选择…")), react.createElement("p", { className: "gw-hint" }, "仓库会克隆到这个目录下新建的同名子目录；这里会记住你上次选择的目录。")), react.createElement("div", { className: "gw-switchRow" }, react.createElement("button", {
					type: "button",
					role: "switch",
					"aria-checked": shallow,
					"aria-label": "浅克隆",
					className: "gw-switch",
					onClick: toggleShallow,
					disabled: cloning
				}, react.createElement("span", { className: "gw-switchThumb" })), react.createElement("div", { className: "gw-switchText" }, react.createElement("div", { className: "gw-switchTitle" }, "浅克隆（--depth 1）"), react.createElement("div", { className: "gw-hint" }, "默认关闭，克隆完整提交历史；打开后只拉取最近一次提交，更快、更省空间。"))), react.createElement("div", { className: "gw-actions" }, react.createElement("button", {
					type: "submit",
					className: "gw-btn gw-btn--primary",
					disabled: cloning || gitAvailable === false
				}, cloning ? "克隆中…" : "克隆"), cloning ? react.createElement("span", {
					className: "gw-hint",
					role: "status"
				}, "正在克隆并添加工作区，仓库较大时请稍候…") : null)), added === null ? null : react.createElement("div", {
					className: "gw-status gw-status--ok",
					role: "status"
				}, react.createElement("div", { className: "gw-statusTitle" }, `已添加工作区「${added.title}」`), react.createElement("div", { className: "gw-statusPath" }, added.path)), failure === null ? null : react.createElement("div", {
					className: "gw-status gw-status--error",
					role: "alert"
				}, react.createElement("div", { className: "gw-statusTitle" }, failure.message), failure.detail === void 0 || failure.detail === "" ? null : react.createElement("pre", { className: "gw-detail" }, failure.detail))));
			};
		}
		/** Component-local stylesheet; every color is a Harness theme token. */
		const CSS$1 = `
.gw-page { box-sizing: border-box; padding: 2px 0 28px; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.55; font-family: inherit; }
.gw-page * { box-sizing: border-box; }
.gw-inner { display: flex; flex-direction: column; gap: 14px; max-width: 560px; }
.gw-head { display: flex; flex-direction: column; gap: 4px; }
.gw-title { margin: 0; font-size: 15px; font-weight: 600; line-height: 1.4; }
.gw-desc { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.gw-form { display: flex; flex-direction: column; }
.gw-field { display: flex; flex-direction: column; gap: 6px; padding: 12px 0; }
.gw-field + .gw-field { border-top: 0.5px solid var(--dsw-alias-border-l1); }
.gw-label { font-size: 13px; font-weight: 500; }
.gw-input { width: 100%; min-width: 0; height: 34px; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 1.5; }
.gw-input::placeholder { color: var(--dsw-alias-label-secondary); opacity: 0.7; }
.gw-input:focus-visible { outline: none; border-color: var(--dsw-alias-brand-primary); }
.gw-input:disabled { opacity: 0.6; cursor: default; }
.gw-dirRow { display: flex; align-items: center; gap: 8px; }
.gw-btn { flex: none; height: 34px; padding: 0 14px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; cursor: pointer; white-space: nowrap; }
.gw-btn:hover:not(:disabled) { border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); }
.gw-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.gw-btn:disabled { cursor: not-allowed; opacity: 0.45; }
.gw-btn--primary { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); color: #fff; font-weight: 500; }
.gw-btn--primary:hover:not(:disabled) { background: var(--dsw-alias-brand-primary); filter: brightness(1.06); }
.gw-hint { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.gw-switchRow { display: flex; align-items: flex-start; gap: 10px; padding: 14px 0 2px; }
.gw-switch { position: relative; flex: none; width: 36px; height: 20px; margin-top: 1px; padding: 2px; border: 0; border-radius: 999px; background: var(--dsw-alias-border-l2); cursor: pointer; }
.gw-switch[aria-checked='true'] { background: var(--dsw-alias-brand-primary); }
.gw-switch:disabled { cursor: default; opacity: 0.5; }
.gw-switch:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.gw-switchThumb { display: block; width: 16px; height: 16px; border-radius: 50%; background: #fff; transition: transform 120ms ease; }
.gw-switch[aria-checked='true'] .gw-switchThumb { transform: translateX(16px); }
.gw-switchText { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.gw-switchTitle { font-size: 13px; font-weight: 500; }
.gw-actions { display: flex; align-items: center; gap: 10px; padding-top: 14px; }
.gw-status { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); font-size: 12px; }
.gw-statusTitle { font-weight: 500; }
.gw-statusPath { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.gw-status--ok { border-color: var(--dsw-alias-state-success-primary); }
.gw-status--ok .gw-statusTitle { color: var(--dsw-alias-state-success-primary); }
.gw-status--warn { border-color: var(--dsw-alias-state-warn-primary); }
.gw-status--warn .gw-statusTitle { color: var(--dsw-alias-state-warn-primary); }
.gw-status--error { border-color: var(--dsw-alias-state-error-primary); }
.gw-status--error .gw-statusTitle { color: var(--dsw-alias-state-error-primary); }
.gw-detail { margin: 2px 0 0; max-height: 160px; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }

/* 手机上页面贴边，输入框与按钮抬到手指能点中的尺寸。 */
@media (max-width: 600px) {
  .gw-page { padding: 12px 16px calc(20px + env(safe-area-inset-bottom)); }
}
@media (hover: none), (pointer: coarse) {
  .gw-input { font-size: 16px; }
  .gw-btn { min-height: 36px; }
  .gw-switch { width: 44px; height: 26px; }
  .gw-switchThumb { width: 20px; height: 20px; }
}
`;
		// src/git-workspace/git-parse.ts
		/**
		* Parse one unified diff into hunks.
		* @param text - `show`/`diff` patch output.
		* @param path - repository-relative path the patch describes.
		* @param truncated - whether the Host cut the output.
		* @returns the displayable diff.
		*/
		function parseUnifiedDiff(text, path, truncated = false) {
			const binary = /^Binary files .* differ$/m.test(text) || /^GIT binary patch$/m.test(text);
			const hunks = [];
			let current;
			let oldLine = 0;
			let newLine = 0;
			const flush = () => {
				if (current === void 0) return;
				hunks.push(current);
				current = void 0;
			};
			for (const line of text.split("\n")) {
				const header = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line);
				if (header !== null) {
					flush();
					const oldStart = Number(header[1]);
					const oldLines = header[2] === void 0 ? 1 : Number(header[2]);
					const newStart = Number(header[3]);
					const newLines = header[4] === void 0 ? 1 : Number(header[4]);
					oldLine = oldStart;
					newLine = newStart;
					current = {
						oldStart,
						oldLines,
						newStart,
						newLines,
						lines: []
					};
					continue;
				}
				if (current === void 0) continue;
				if (line.startsWith("diff --git ")) break;
				if (line.startsWith("\\ No newline")) continue;
				if (line.startsWith("+")) {
					current.lines.push({
						kind: "+",
						text: line.slice(1),
						oldLine: null,
						newLine
					});
					newLine += 1;
					continue;
				}
				if (line.startsWith("-")) {
					current.lines.push({
						kind: "-",
						text: line.slice(1),
						oldLine,
						newLine: null
					});
					oldLine += 1;
					continue;
				}
				if (line.startsWith(" ")) {
					current.lines.push({
						kind: " ",
						text: line.slice(1),
						oldLine,
						newLine
					});
					oldLine += 1;
					newLine += 1;
					continue;
				}
			}
			flush();
			return {
				path,
				binary,
				truncated,
				hunks
			};
		}
		// src/git-workspace/window/lanes.ts
		/**
		* Assign one lane per commit.
		*
		* The input is expected in git order (children before parents). Each row keeps
		* the active lane vector so the renderer can draw continuous vertical lines.
		* @param commits - one page of commits.
		* @returns one graph row per commit.
		*/
		function computeGraph(commits) {
			const lanes = [];
			const rows = [];
			for (const commit of commits) {
				const before = lanes.slice();
				let lane = lanes.indexOf(commit.oid);
				if (lane < 0) {
					lanes.push(commit.oid);
					lane = lanes.length - 1;
				}
				const firstParent = commit.parents[0];
				if (firstParent !== void 0) lanes[lane] = firstParent;
				else lanes.splice(lane, 1);
				let merged = false;
				for (const parent of commit.parents.slice(1)) {
					merged = true;
					if (!lanes.includes(parent)) lanes.splice(lane + 1, 0, parent);
				}
				rows.push({
					oid: commit.oid,
					lane: Math.max(0, lane),
					before,
					after: lanes.slice(),
					merged
				});
			}
			return rows;
		}
		// src/git-workspace/window/icons.ts
		/**
		* Inline SVG icons for the Git tool window.
		*
		* The browser half cannot import the product's icon set, so the handful of
		* glyphs the panel needs live here as plain elements using `currentColor`.
		*
		* @module dsh-session-map/git-workspace/window/icons
		*/
		/** Build one 16×16 stroke icon. */
		function icon(path, props, filled = false) {
			const size = props.size ?? 16;
			return react.createElement("svg", {
				width: size,
				height: size,
				viewBox: "0 0 16 16",
				"aria-hidden": "true",
				focusable: "false"
			}, react.createElement("path", {
				d: path,
				fill: filled ? "currentColor" : "none",
				stroke: filled ? "none" : "currentColor",
				strokeWidth: 1.5,
				strokeLinecap: "round",
				strokeLinejoin: "round"
			}));
		}
		/** Sidebar entry icon; receives the owner's selected state. */
		function GitPanelIcon(props) {
			return react.createElement("span", { className: props.active ? "dgw-panelIcon dgw-panelIcon--active" : "dgw-panelIcon" }, icon("M4 3.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM4 9.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM12 3.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM4 6.5v3M12 5h-4.5A3.5 3.5 0 0 0 4 8.5v1", { size: props.size }));
		}
		/** Local branch. */
		function BranchIcon(props) {
			return icon("M4 3.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM4 9.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM12 3.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM4 6.5v3M12 5h-4.5A3.5 3.5 0 0 0 4 8.5v1", props);
		}
		/** Remote-tracking branch. */
		function RemoteIcon(props) {
			return icon("M3 8a5 5 0 0 1 5-5M13 8a5 5 0 0 1-5 5M6 8h4M8 6v4", props);
		}
		/** Tag. */
		function TagIcon(props) {
			return icon("M3 3h5l5 5-5 5-5-5V3ZM5.5 5.5h.01", props);
		}
		/** Commit node. */
		function CommitIcon(props) {
			return icon("M8 2v12M8 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z", props);
		}
		/** Generic file. */
		function FileIcon(props) {
			return icon("M4 2h5l3 3v9H4V2ZM9 2v3h3", props);
		}
		/** Folder. */
		function FolderIcon(props) {
			return icon("M2 4h4l1.5 2H14v7H2V4Z", props);
		}
		/** Refresh. */
		function RefreshIcon(props) {
			return icon("M13 8a5 5 0 1 1-1.5-3.5M13 3v3.5H9.5", props);
		}
		/** Fetch. */
		function FetchIcon(props) {
			return icon("M8 2v8M5 7l3 3 3-3M3 13h10", props);
		}
		/** Push. */
		function PushIcon(props) {
			return icon("M8 13V5M5 8l3-3 3 3M3 2h10", props);
		}
		/** Chevron; rotate with CSS. */
		function ChevronIcon(props) {
			return icon("M6 4l4 4-4 4", props);
		}
		/** Search. */
		function SearchIcon(props) {
			return icon("M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM10.5 10.5 14 14", props);
		}
		/** Copy. */
		function CopyIcon(props) {
			return icon("M6 6h7v7H6V6ZM3 10V3h7", props);
		}
		/** Close. */
		function CloseIcon(props) {
			return icon("M4 4l8 8M12 4l-8 8", props);
		}
		/** Panel toggle (rectangle with a divider); used for the commit panel. */
		function PanelLeftIcon(props) {
			return icon("M2 3h12v10H2zM6 3v10", props);
		}
		/** Side-by-side diff presentation. */
		function SideBySideIcon(props) {
			return icon("M2 3h5v10H2zM9 3h5v10H9z", props);
		}
		/** Unified diff presentation. */
		function UnifiedIcon(props) {
			return icon("M2 3h12M2 6h12M2 9h12M2 12h8", props);
		}
		// src/git-workspace/window/diff-view.ts
		/**
		* Diff rendering shared by the two Git carriers: the main tool-window panel and
		* the right-column page.
		*
		* `pairDiffRows` is pure (it turns hunks into side-by-side rows), so the pairing
		* rule has a unit test without a browser. The unified branch keeps the markup
		* the main panel has shipped with; the side-by-side branch is new and only the
		* right-column page turns it on.
		*
		* @module dsh-session-map/git-workspace/window/diff-view
		*/
		/** Count the added and removed lines of a parsed diff. */
		function diffStats(diff) {
			if (diff === null) return {
				adds: 0,
				dels: 0
			};
			let adds = 0;
			let dels = 0;
			for (const hunk of diff.hunks) for (const line of hunk.lines) if (line.kind === "+") adds += 1;
			else if (line.kind === "-") dels += 1;
			return {
				adds,
				dels
			};
		}
		/** Render one hunk caption. */
		function hunkCaption(hunk) {
			return `@@ -${hunk.oldStart},${hunk.oldLines} +${hunk.newStart},${hunk.newLines} @@`;
		}
		/**
		* Turn hunks into side-by-side rows: a run of `-` lines pairs with the `+` run
		* that follows it, a `+` without a matching `-` sits on the right only, and a
		* context line sits on both sides.
		* @param hunks - parsed diff hunks.
		* @returns the aligned rows, hunk captions included.
		*/
		function pairDiffRows(hunks) {
			const rows = [];
			for (const hunk of hunks) {
				rows.push({
					kind: "hunk",
					text: hunkCaption(hunk)
				});
				let index = 0;
				while (index < hunk.lines.length) {
					const line = hunk.lines[index];
					if (line === void 0) break;
					if (line.kind === " ") {
						rows.push({
							kind: "pair",
							left: line,
							right: line
						});
						index += 1;
						continue;
					}
					if (line.kind === "+") {
						rows.push({
							kind: "pair",
							left: null,
							right: line
						});
						index += 1;
						continue;
					}
					const deletions = [];
					while (index < hunk.lines.length && hunk.lines[index]?.kind === "-") {
						const candidate = hunk.lines[index];
						if (candidate !== void 0) deletions.push(candidate);
						index += 1;
					}
					const additions = [];
					while (index < hunk.lines.length && hunk.lines[index]?.kind === "+") {
						const candidate = hunk.lines[index];
						if (candidate !== void 0) additions.push(candidate);
						index += 1;
					}
					const pairs = Math.max(deletions.length, additions.length);
					for (let pair = 0; pair < pairs; pair += 1) rows.push({
						kind: "pair",
						left: deletions[pair] ?? null,
						right: additions[pair] ?? null
					});
				}
			}
			return rows;
		}
		/** One line's two gutters plus its text, in the unified presentation. */
		function unifiedLine(line, key) {
			return react.createElement("div", {
				className: line.kind === "+" ? "dgw-diffLine dgw-diffLine--add" : line.kind === "-" ? "dgw-diffLine dgw-diffLine--del" : "dgw-diffLine",
				key
			}, react.createElement("span", { className: "dgw-diffLineNo" }, line.oldLine === null ? "" : String(line.oldLine)), react.createElement("span", { className: "dgw-diffLineNo" }, line.newLine === null ? "" : String(line.newLine)), react.createElement("span", { className: "dgw-diffSign" }, line.kind === " " ? " " : line.kind), react.createElement("span", null, line.text));
		}
		/** One code line inside a side pane; the line number lives in the centre gutter. */
		function sideLine(line, key) {
			const tone = line === null ? "" : line.kind === "+" ? " dgw-diffSideRow--add" : line.kind === "-" ? " dgw-diffSideRow--del" : "";
			return react.createElement("div", {
				className: `dgw-diffSideRow${tone}`,
				key
			}, react.createElement("span", { className: "dgw-diffSideText" }, line === null ? "" : line.text));
		}
		/** One row of the fixed centre gutter: old number on the left, new on the right. */
		function gutterLine(left, right, key) {
			const leftTone = left !== null && left.kind === "-" ? " dgw-diffGutterNo--del" : "";
			const rightTone = right !== null && right.kind === "+" ? " dgw-diffGutterNo--add" : "";
			return react.createElement("div", {
				className: "dgw-diffGutterRow",
				key
			}, react.createElement("span", { className: `dgw-diffGutterNo${leftTone}` }, left === null || left.oldLine === null ? "" : String(left.oldLine)), react.createElement("span", { className: `dgw-diffGutterNo${rightTone}` }, right === null || right.newLine === null ? "" : String(right.newLine)));
		}
		/**
		* Side-by-side presentation as two horizontal scroll panes plus a fixed centre
		* gutter. The line numbers never move horizontally: only the code panes scroll,
		* their horizontal positions are linked, and all three columns mirror vertical
		* scrolling so rows stay aligned.
		*/
		function SideDiff(props) {
			const rootRef = react.useRef(null);
			const leftRef = react.useRef(null);
			const rightRef = react.useRef(null);
			const gutterTrackRef = react.useRef(null);
			const syncing = react.useRef(false);
			react.useEffect(() => {
				const root = rootRef.current;
				if (root === null) return void 0;
				const onWheel = (event) => {
					if (event.ctrlKey) return;
					const target = event.target instanceof Element ? event.target.closest(".dgw-diffSidePane") : null;
					const pane = target instanceof HTMLElement ? target : leftRef.current;
					if (pane === null) return;
					event.preventDefault();
					const horizontal = event.shiftKey && event.deltaX === 0;
					pane.scrollTop += horizontal ? 0 : event.deltaY * 1.8;
					pane.scrollLeft += (horizontal ? event.deltaY : event.deltaX) * 1.8;
				};
				root.addEventListener("wheel", onWheel, { passive: false });
				return () => root.removeEventListener("wheel", onWheel);
			}, []);
			const syncScroll = (event) => {
				if (syncing.current) return;
				const source = event.currentTarget;
				syncing.current = true;
				const other = source === leftRef.current ? rightRef.current : leftRef.current;
				if (other !== null) {
					other.scrollTop = source.scrollTop;
					const sourceMax = source.scrollWidth - source.clientWidth;
					const targetMax = other.scrollWidth - other.clientWidth;
					other.scrollLeft = sourceMax <= 0 ? 0 : Math.round(source.scrollLeft / sourceMax * Math.max(0, targetMax));
				}
				if (gutterTrackRef.current !== null) gutterTrackRef.current.style.transform = `translateY(${-source.scrollTop}px)`;
				requestAnimationFrame(() => {
					syncing.current = false;
				});
			};
			const rows = pairDiffRows(props.hunks);
			const left = rows.map((row, index) => row.kind === "hunk" ? react.createElement("div", {
				className: "dgw-diffSideHunk",
				key: `h${index}`
			}, row.text) : sideLine(row.left, `l${index}`));
			const gutter = rows.map((row, index) => row.kind === "hunk" ? react.createElement("div", {
				className: "dgw-diffGutterHunk",
				key: `h${index}`
			}) : gutterLine(row.left, row.right, `g${index}`));
			const right = rows.map((row, index) => row.kind === "hunk" ? react.createElement("div", {
				className: "dgw-diffSideHunk dgw-diffSideHunk--blank",
				key: `h${index}`
			}) : sideLine(row.right, `r${index}`));
			return react.createElement("div", {
				className: "dgw-diff dgw-diffSide",
				ref: rootRef,
				title: "并排视图：行号固定在中间，左右代码栏横向滚动联动，竖向滚动保持对齐（Shift + 滚轮或触控板）"
			}, react.createElement("div", {
				className: "dgw-diffSidePane",
				ref: leftRef,
				onScroll: syncScroll
			}, ...left), react.createElement("div", { className: "dgw-diffSideGutter" }, react.createElement("div", {
				className: "dgw-diffGutterTrack",
				ref: gutterTrackRef
			}, ...gutter)), react.createElement("div", {
				className: "dgw-diffSidePane",
				ref: rightRef,
				onScroll: syncScroll
			}, ...right));
		}
		/** Render one diff in the requested presentation. */
		function DiffView(props) {
			if (props.file === null) return react.createElement("div", { className: "dgw-empty" }, react.createElement("div", { className: "dgw-emptyBox" }, "选择一个文件查看差异"));
			if (props.loading) return react.createElement("div", { className: "dgw-loading" }, "正在读取差异…");
			if (props.diff === null) return react.createElement("div", { className: "dgw-empty" }, react.createElement("div", { className: "dgw-emptyBox" }, props.hint ?? "没有可显示的差异"));
			if (props.diff.binary) return react.createElement("div", { className: "dgw-empty" }, react.createElement("div", { className: "dgw-emptyBox" }, "二进制文件，无法预览差异"));
			if (props.diff.hunks.length === 0) return react.createElement("div", { className: "dgw-empty" }, react.createElement("div", { className: "dgw-emptyBox" }, props.hint ?? "没有可显示的差异"));
			if (props.mode === "side") return react.createElement(SideDiff, { hunks: props.diff.hunks });
			return react.createElement("div", { className: "dgw-diff" }, ...props.diff.truncated ? [react.createElement("div", {
				className: "dgw-hunkHead",
				key: "truncated"
			}, "差异过大，已截断")] : [], ...props.diff.hunks.flatMap((hunk, hunkIndex) => [react.createElement("div", {
				className: "dgw-hunkHead",
				key: `h${hunkIndex}`
			}, hunkCaption(hunk)), ...hunk.lines.map((line, lineIndex) => unifiedLine(line, `${hunkIndex}-${lineIndex}`))]));
		}
		// src/git-workspace/window/log.ts
		/**
		* Presentational panes for the log tab: the branch tree, the commit list with
		* client-side graph lanes, and the commit-detail/diff column.
		*
		* These components own only local view state (search text, section collapse);
		* every fetch, selection and refresh decision lives in the shell so an SSR test
		* can render each pane from plain props.
		*
		* @module dsh-session-map/git-workspace/window/log
		*/
		/** Format one ISO timestamp the way the tool window shows it. */
		function formatWhen(value) {
			const date = new Date(value);
			if (Number.isNaN(date.getTime())) return value;
			const now = /* @__PURE__ */ new Date();
			const sameDay = date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
			const time = `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
			if (sameDay) return `今天 ${time}`;
			const day = `${String(date.getMonth() + 1).padStart(2, "0")}/${String(date.getDate()).padStart(2, "0")}`;
			if (date.getFullYear() === now.getFullYear()) return `${day} ${time}`;
			return `${date.getFullYear()}/${day} ${time}`;
		}
		/** One display label for a commit's refs, merging `origin/x` with local `x`. */
		function refLabels(row) {
			const labels = [];
			for (const tag of row.refs.tags) labels.push({
				text: tag,
				tag: true
			});
			const remote = new Set(row.refs.remoteBranches);
			for (const branch of row.refs.branches) {
				const match = [...remote].find((candidate) => candidate === branch || candidate.endsWith(`/${branch}`));
				if (match !== void 0) {
					labels.push({
						text: `${match.split("/")[0]} & ${branch}`,
						tag: false
					});
					remote.delete(match);
				} else labels.push({
					text: branch,
					tag: false
				});
			}
			for (const branch of remote) labels.push({
				text: branch,
				tag: false
			});
			return labels;
		}
		/** Event used to keep at most one context menu open across the tree and list. */
		const MENU_EXCLUSIVE_EVENT = "dsh-git-window:menu-open";
		/** Ask any other git list to close its context menu before this one opens. */
		function announceMenuOpen() {
			if (typeof window !== "undefined") window.dispatchEvent(new Event(MENU_EXCLUSIVE_EVENT));
		}
		/** One vertical guide per branch-tree nesting level. */
		function treeGuides(depth, prefix) {
			return Array.from({ length: depth }, (_, index) => react.createElement("span", {
				className: "dgw-treeGuide",
				key: `${prefix}-g${index}`
			}));
		}
		/** Render one branch row. */
		function branchRow(branch, active, depth, onSelect, onCheckout, onMenu) {
			const badge = branch.track === null ? null : branch.track.gone ? "gone" : [branch.track.ahead > 0 ? `↑${branch.track.ahead}` : "", branch.track.behind > 0 ? `↓${branch.track.behind}` : ""].filter(Boolean).join(" ");
			const icon = branch.type === "remote" ? react.createElement(RemoteIcon, { size: 14 }) : branch.type === "tag" ? react.createElement(TagIcon, { size: 14 }) : react.createElement(BranchIcon, { size: 14 });
			return react.createElement("div", {
				key: branch.ref,
				className: [
					"dgw-treeRow",
					branch.isHead ? "dgw-treeRow--current" : "",
					active ? "dgw-treeRow--active" : ""
				].filter(Boolean).join(" "),
				style: { paddingLeft: 38 },
				onClick: onSelect,
				onDoubleClick: branch.type === "local" ? onCheckout : void 0,
				onContextMenu: branch.type === "remote" ? void 0 : onMenu,
				title: branch.name
			}, ...treeGuides(depth, branch.ref), icon, react.createElement("span", { className: "dgw-treeName" }, branch.name.split("/").at(-1) ?? branch.name), badge === null || badge === "" ? null : react.createElement("span", { className: "dgw-treeBadge" }, badge));
		}
		/**
		* Fold slash-separated branch names into a tree.
		* @param branches - branches of one namespace.
		* @returns the sorted forest.
		*/
		function buildBranchTree(branches) {
			const roots = [];
			for (const branch of branches) {
				const parts = branch.name.split("/");
				let level = roots;
				let path = "";
				for (let index = 0; index < parts.length; index += 1) {
					const segment = parts[index];
					path = path === "" ? segment : `${path}/${segment}`;
					let node = level.find((candidate) => candidate.segment === segment);
					if (node === void 0) {
						node = {
							segment,
							path,
							children: []
						};
						level.push(node);
					}
					if (index === parts.length - 1) node.branch = branch;
					level = node.children;
				}
			}
			const sort = (nodes) => {
				nodes.sort((left, right) => left.segment.localeCompare(right.segment));
				for (const node of nodes) sort(node.children);
			};
			sort(roots);
			return roots;
		}
		/** Count leaves under one folded node. */
		function leafCount(node) {
			if (node.branch !== void 0 && node.children.length === 0) return 1;
			return node.children.reduce((total, child) => total + leafCount(child), 0);
		}
		/** Every folder path in one forest, for expand/collapse-all. */
		function folderPathsOf(nodes) {
			const paths = [];
			const walk = (list) => {
				for (const node of list) {
					if (node.children.length > 0) paths.push(node.path);
					walk(node.children);
				}
			};
			walk(nodes);
			return paths;
		}
		/** Render the branch panel. */
		function BranchTree(props) {
			const [filter, setFilter] = react.useState("");
			const [localOpen, setLocalOpen] = react.useState(true);
			const [remoteOpen, setRemoteOpen] = react.useState(true);
			const [tagsOpen, setTagsOpen] = react.useState(true);
			const [collapsedFolders, setCollapsedFolders] = react.useState(/* @__PURE__ */ new Set());
			const [menu, setMenu] = react.useState(null);
			const needle = filter.trim().toLowerCase();
			const matches = (branch) => needle === "" || branch.name.toLowerCase().includes(needle);
			const locals = props.branches.filter((branch) => branch.type === "local" && matches(branch));
			const remotes = props.branches.filter((branch) => branch.type === "remote" && matches(branch));
			const tags = props.branches.filter((branch) => branch.type === "tag" && matches(branch));
			const current = props.head.branch;
			const localTree = buildBranchTree(locals);
			const remoteTree = buildBranchTree(remotes);
			const folderPaths = [...folderPathsOf(localTree), ...folderPathsOf(remoteTree)];
			const expandAllFolders = () => setCollapsedFolders(/* @__PURE__ */ new Set());
			const collapseAllFolders = () => setCollapsedFolders(new Set(folderPaths));
			react.useEffect(() => {
				if (menu === null) return void 0;
				const close = () => setMenu(null);
				const onKey = (event) => {
					if (event.key === "Escape") close();
				};
				const onOtherMenu = () => close();
				window.addEventListener("click", close);
				window.addEventListener("keydown", onKey);
				window.addEventListener("scroll", close, true);
				window.addEventListener(MENU_EXCLUSIVE_EVENT, onOtherMenu);
				return () => {
					window.removeEventListener("click", close);
					window.removeEventListener("keydown", onKey);
					window.removeEventListener("scroll", close, true);
					window.removeEventListener(MENU_EXCLUSIVE_EVENT, onOtherMenu);
				};
			}, [menu]);
			const openMenu = (event, entry) => {
				event.preventDefault();
				event.stopPropagation();
				if (entry.branch !== void 0) props.onSelect(entry.branch.name);
				else if (entry.tag !== void 0) props.onSelect(entry.tag.name);
				announceMenuOpen();
				setMenu({
					x: event.clientX,
					y: event.clientY,
					...entry
				});
			};
			const toggleFolder = (path) => {
				setCollapsedFolders((previous) => {
					const next = new Set(previous);
					if (next.has(path)) next.delete(path);
					else next.add(path);
					return next;
				});
			};
			const menuItem = (label, action) => react.createElement("button", {
				className: "dgw-menuItem",
				type: "button",
				key: label,
				onClick: (event) => {
					event.stopPropagation();
					setMenu(null);
					action();
				}
			}, label);
			const renderNodes = (nodes, depth) => nodes.flatMap((node) => {
				const rows = [];
				const paddingLeft = 20;
				if (node.branch !== void 0 && node.children.length === 0) {
					const branch = node.branch;
					rows.push(branchRow(branch, props.selectedRef === branch.name, depth, () => props.onSelect(branch.name), () => props.onCheckout(branch.name), (event) => openMenu(event, { branch })));
					return rows;
				}
				if (node.branch !== void 0) {
					const branch = node.branch;
					rows.push(branchRow(branch, props.selectedRef === branch.name, depth, () => props.onSelect(branch.name), () => props.onCheckout(branch.name), (event) => openMenu(event, { branch })));
				}
				const open = needle !== "" || !collapsedFolders.has(node.path);
				rows.push(react.createElement("button", {
					key: `folder:${node.path}`,
					className: "dgw-treeRow dgw-treeRow--folder",
					style: { paddingLeft },
					type: "button",
					"data-open": open,
					onClick: () => toggleFolder(node.path)
				}, ...treeGuides(depth, node.path), react.createElement(ChevronIcon, { size: 12 }), react.createElement(FolderIcon, { size: 14 }), react.createElement("span", { className: "dgw-treeName" }, node.segment), react.createElement("span", { className: "dgw-treeBadge" }, String(leafCount(node)))));
				if (open) rows.push(...renderNodes(node.children, depth + 1));
				return rows;
			});
			return react.createElement("div", { className: "dgw-tree" }, react.createElement("div", { className: "dgw-treeHead" }, react.createElement("span", { className: "dgw-search" }, react.createElement(SearchIcon, { size: 13 }), react.createElement("input", {
				className: "dgw-searchInput",
				type: "search",
				placeholder: "分支或标签",
				value: filter,
				onChange: (event) => setFilter(event.target.value),
				"aria-label": "过滤分支"
			})), react.createElement("button", {
				className: "dgw-iconBtn",
				type: "button",
				title: "新建分支",
				"aria-label": "新建分支",
				onClick: () => props.onCreateBranch(current ?? void 0)
			}, "+")), react.createElement("div", { className: "dgw-treeScroll" }, folderPaths.length === 0 ? null : react.createElement("div", { className: "dgw-treeActions" }, react.createElement("button", {
				className: "dgw-linkBtn",
				type: "button",
				onClick: expandAllFolders
			}, "全部展开"), react.createElement("button", {
				className: "dgw-linkBtn",
				type: "button",
				onClick: collapseAllFolders
			}, "全部收起")), react.createElement("div", { className: "dgw-treeSectionHead" }, "HEAD(当前分支)"), current === null ? react.createElement("div", {
				className: `dgw-treeRow${props.head.detached ? "" : " dgw-treeRow--current"}`,
				style: { paddingLeft: 38 }
			}, react.createElement(CommitIcon, { size: 14 }), react.createElement("span", { className: "dgw-treeName" }, props.head.detached ? "HEAD 已分离" : "HEAD")) : react.createElement("div", {
				className: `dgw-treeRow dgw-treeRow--current${props.selectedRef === null ? " dgw-treeRow--active" : ""}`,
				style: { paddingLeft: 38 },
				onClick: () => props.onSelect(null),
				title: current
			}, react.createElement(BranchIcon, { size: 14 }), react.createElement("span", { className: "dgw-treeName" }, current), react.createElement("span", { className: "dgw-treeBadge" }, "HEAD")), react.createElement("button", {
				className: "dgw-treeSectionHead",
				"data-open": localOpen,
				onClick: () => setLocalOpen((open) => !open),
				type: "button"
			}, react.createElement(ChevronIcon, { size: 12 }), `本地 (${locals.length})`), localOpen ? renderNodes(localTree, 0) : null, react.createElement("button", {
				className: "dgw-treeSectionHead",
				"data-open": remoteOpen,
				onClick: () => setRemoteOpen((open) => !open),
				type: "button"
			}, react.createElement(ChevronIcon, { size: 12 }), `远程 (${remotes.length})`), remoteOpen ? renderNodes(remoteTree, 0) : null, tags.length === 0 ? null : react.createElement("button", {
				className: "dgw-treeSectionHead",
				"data-open": tagsOpen,
				onClick: () => setTagsOpen((open) => !open),
				type: "button"
			}, react.createElement(ChevronIcon, { size: 12 }), `标签 (${tags.length})`), tags.length === 0 || !tagsOpen ? null : tags.map((tag) => branchRow(tag, props.selectedRef === tag.name, 0, () => props.onSelect(tag.name), () => void 0, (event) => openMenu(event, { tag })))), menu === null ? null : react.createElement("div", {
				className: "dgw-menu",
				style: {
					left: Math.max(8, Math.min(menu.x, typeof window === "undefined" ? menu.x : window.innerWidth - 200)),
					top: Math.max(8, Math.min(menu.y, typeof window === "undefined" ? menu.y : window.innerHeight - 240))
				}
			}, ...menu.branch === void 0 ? [menuItem("在日志中查看", () => props.onSelect(menu.tag?.name ?? null)), menuItem("删除标签…", () => {
				if (menu.tag !== void 0) props.onDeleteTag(menu.tag.name);
			})] : [
				menuItem("检出", () => {
					if (menu.branch !== void 0) props.onCheckout(menu.branch.name);
				}),
				menuItem("从此分支新建…", () => {
					if (menu.branch !== void 0) props.onCreateBranch(menu.branch.name);
				}),
				menuItem("合并到当前分支", () => {
					if (menu.branch !== void 0) props.onMergeBranch(menu.branch.name);
				}),
				menuItem("将当前分支变基到此处", () => {
					if (menu.branch !== void 0) props.onRebaseBranch(menu.branch.name);
				}),
				menuItem("重命名…", () => {
					if (menu.branch !== void 0) props.onRenameBranch(menu.branch.name);
				}),
				menuItem("删除…", () => {
					if (menu.branch !== void 0) props.onDeleteBranch(menu.branch.name);
				}),
				...menu.branch?.isHead === true ? [menuItem("强制推送（--force-with-lease）…", () => {
					if (menu.branch !== void 0) props.onForcePush(menu.branch.name);
				})] : []
			]));
		}
		/** Lane palette; the gutter is an SVG so colour comes from here, not CSS. */
		const LANE_PALETTE = [
			"#4f9cf9",
			"#b48ead",
			"#7ec699",
			"#e8a87c",
			"#f07178",
			"#56b6c2",
			"#e5c07b",
			"#c678dd"
		];
		/** One row's graph gutter. */
		function Gutter(props) {
			const step = 12;
			const height = 26;
			const middle = height / 2;
			const x = (lane) => 6 + lane * step;
			const colour = (lane) => LANE_PALETTE[lane % LANE_PALETTE.length];
			const beforeIndex = new Map(props.before.map((oid, index) => [oid, index]));
			const afterIndex = new Map(props.after.map((oid, index) => [oid, index]));
			const extraParents = props.parents.slice(1);
			const openedLanes = /* @__PURE__ */ new Set();
			for (const parent of extraParents) {
				const index = afterIndex.get(parent);
				if (index !== void 0 && !beforeIndex.has(parent)) openedLanes.add(index);
			}
			const children = [];
			const coveredAfter = /* @__PURE__ */ new Set();
			props.before.forEach((oid, index) => {
				const next = afterIndex.get(oid);
				if (next === void 0 || next === index) {
					children.push(react.createElement("line", {
						key: `b${index}`,
						x1: x(index),
						y1: 0,
						x2: x(index),
						y2: middle,
						stroke: colour(index),
						strokeWidth: 1.5,
						strokeLinecap: "round"
					}));
					return;
				}
				coveredAfter.add(next);
				children.push(react.createElement("path", {
					key: `b${index}`,
					className: "dgw-laneShift",
					d: `M ${x(index)} 0 L ${x(next)} ${height}`,
					fill: "none",
					stroke: colour(next),
					strokeWidth: 1.5,
					strokeLinecap: "round"
				}));
			});
			props.after.forEach((oid, index) => {
				if (openedLanes.has(index) || coveredAfter.has(index)) return;
				children.push(react.createElement("line", {
					key: `a${index}`,
					x1: x(index),
					y1: middle,
					x2: x(index),
					y2: height,
					stroke: colour(index),
					strokeWidth: 1.5,
					strokeLinecap: "round"
				}));
			});
			extraParents.forEach((parent, index) => {
				const target = afterIndex.get(parent);
				if (target === void 0 || target === props.lane) return;
				const from = x(props.lane);
				const to = x(target);
				children.push(react.createElement("path", {
					key: `m${index}`,
					className: "dgw-mergeEdge",
					d: `M ${from} ${middle} C ${from} 20, ${to} 19, ${to} ${height}`,
					fill: "none",
					stroke: colour(target),
					strokeWidth: 1.5,
					strokeLinecap: "round"
				}));
			});
			children.push(react.createElement("circle", {
				key: "dot",
				cx: x(props.lane),
				cy: middle,
				r: 3.5,
				fill: colour(props.lane),
				stroke: "var(--dsw-alias-bg-base)",
				strokeWidth: 1.5
			}));
			return react.createElement("svg", {
				className: "dgw-gutter",
				width: props.width,
				height
			}, ...children);
		}
		/** Render the commit list. */
		function LogList(props) {
			const gutterWidth = props.graph.reduce((max, row) => Math.max(max, row.lane + 1, row.before.length, row.after.length), 1) * 12 + 8;
			const [menu, setMenu] = react.useState(null);
			const [selectedOids, setSelectedOids] = react.useState(() => new Set(props.selectedOid === null ? [] : [props.selectedOid]));
			const anchorRef = react.useRef(props.selectedOid);
			react.useEffect(() => {
				const available = new Set(props.commits.map((commit) => commit.oid));
				setSelectedOids((previous) => {
					const next = new Set([...previous].filter((oid) => available.has(oid)));
					if (next.size === previous.size && [...next].every((oid) => previous.has(oid))) return previous;
					return next;
				});
				if (props.selectedOid !== null && anchorRef.current === null) anchorRef.current = props.selectedOid;
			}, [props.commits, props.selectedOid]);
			react.useEffect(() => {
				props.onSelectionChange?.([...selectedOids]);
			}, [selectedOids, props.onSelectionChange]);
			const selectRow = (commit, event) => {
				const ids = props.commits.map((row) => row.oid);
				const anchor = anchorRef.current;
				let next;
				if (event.shiftKey && anchor !== null) {
					const from = ids.indexOf(anchor);
					const to = ids.indexOf(commit.oid);
					if (from >= 0 && to >= 0) {
						const low = Math.min(from, to);
						const high = Math.max(from, to);
						next = new Set(ids.slice(low, high + 1));
					} else {
						next = /* @__PURE__ */ new Set([commit.oid]);
						anchorRef.current = commit.oid;
					}
				} else if (event.ctrlKey || event.metaKey) {
					next = new Set(selectedOids);
					if (next.has(commit.oid)) next.delete(commit.oid);
					else next.add(commit.oid);
					anchorRef.current = commit.oid;
				} else {
					next = /* @__PURE__ */ new Set([commit.oid]);
					anchorRef.current = commit.oid;
				}
				setSelectedOids(next);
				props.onSelect(commit.oid);
			};
			react.useEffect(() => {
				if (menu === null) return void 0;
				const close = () => setMenu(null);
				const onKey = (event) => {
					if (event.key === "Escape") close();
				};
				const onOtherMenu = () => close();
				window.addEventListener("click", close);
				window.addEventListener("keydown", onKey);
				window.addEventListener("scroll", close, true);
				window.addEventListener(MENU_EXCLUSIVE_EVENT, onOtherMenu);
				return () => {
					window.removeEventListener("click", close);
					window.removeEventListener("keydown", onKey);
					window.removeEventListener("scroll", close, true);
					window.removeEventListener(MENU_EXCLUSIVE_EVENT, onOtherMenu);
				};
			}, [menu]);
			const menuItem = (label, action, key) => react.createElement("button", {
				className: "dgw-menuItem",
				type: "button",
				key: key ?? label,
				onClick: (event) => {
					event.stopPropagation();
					setMenu(null);
					action();
				}
			}, label);
			return react.createElement("div", { className: "dgw-list" }, react.createElement("div", { className: "dgw-listHead" }, props.leading, props.branchLabel === null ? null : react.createElement("span", { className: "dgw-chip" }, props.branchLabel, react.createElement("button", {
				className: "dgw-iconBtn",
				style: {
					width: 16,
					height: 16
				},
				onClick: props.onClearBranch,
				title: "显示当前分支",
				type: "button",
				"aria-label": "清除分支过滤"
			}, "×")), react.createElement("span", { className: "dgw-search" }, react.createElement(SearchIcon, { size: 13 }), react.createElement("input", {
				className: "dgw-searchInput",
				type: "search",
				placeholder: "文本或哈希",
				value: props.query,
				onChange: (event) => props.onQueryChange(event.target.value),
				"aria-label": "搜索提交"
			}))), react.createElement("div", { className: "dgw-rows" }, props.commits.length === 0 ? react.createElement("div", { className: "dgw-empty" }, react.createElement("div", { className: "dgw-emptyBox" }, react.createElement("div", null, props.loading ? "正在加载提交…" : props.query === "" ? "没有提交" : "没有匹配的提交"))) : props.commits.map((commit, index) => {
				const graphRow = props.graph[index] ?? {
					lane: 0,
					before: [],
					after: []
				};
				const labels = refLabels(commit);
				return react.createElement("div", {
					key: commit.oid,
					className: [
						"dgw-row",
						selectedOids.has(commit.oid) ? "dgw-row--active" : "",
						commit.parents.length > 1 ? "dgw-row--merge" : ""
					].filter((part) => part !== "").join(" "),
					onClick: (event) => selectRow(commit, event),
					onContextMenu: (event) => {
						event.preventDefault();
						event.stopPropagation();
						announceMenuOpen();
						setMenu({
							x: event.clientX,
							y: event.clientY,
							commit
						});
					},
					title: `${commit.shortOid} ${commit.subject}`
				}, react.createElement(Gutter, {
					lane: graphRow.lane,
					before: graphRow.before,
					after: graphRow.after,
					parents: commit.parents,
					width: gutterWidth
				}), react.createElement("span", { className: "dgw-subject" }, commit.subject), labels.length === 0 ? null : react.createElement("span", { className: "dgw-pills" }, ...labels.slice(0, 3).map((label, labelIndex) => react.createElement("span", {
					key: `${label.text}-${labelIndex}`,
					className: label.tag ? "dgw-pill dgw-pill--tag" : "dgw-pill"
				}, label.text))), react.createElement("span", { className: "dgw-meta" }, commit.author.name), react.createElement("span", { className: "dgw-meta" }, formatWhen(commit.author.date)), react.createElement("button", {
					className: "dgw-rowMenu",
					type: "button",
					title: "提交操作",
					"aria-label": "提交操作",
					onClick: (event) => {
						event.stopPropagation();
						const rect = event.currentTarget.getBoundingClientRect();
						announceMenuOpen();
						setMenu({
							x: rect.left - 170,
							y: rect.bottom + 2,
							commit
						});
					}
				}, "⋯"));
			}), props.hasMore ? react.createElement("button", {
				className: "dgw-loadMore",
				onClick: props.onLoadMore,
				type: "button"
			}, "加载更多") : null), menu === null ? null : react.createElement("div", {
				className: "dgw-menu",
				style: {
					left: Math.max(8, Math.min(menu.x, typeof window === "undefined" ? menu.x : window.innerWidth - 200)),
					top: Math.max(8, Math.min(menu.y, typeof window === "undefined" ? menu.y : window.innerHeight - 220))
				}
			}, menuItem("复制哈希", () => copy$1(menu.commit.oid)), menuItem("创建标签…", () => props.onTagCreate(menu.commit.oid)), menuItem("拣选提交", () => props.onCherryPick(menu.commit.oid)), menuItem("撤销提交", () => props.onRevert(menu.commit.oid)), menuItem("重置到此处…", () => props.onReset(menu.commit.oid))));
		}
		/** File status colour. */
		function statusColour$1(status) {
			switch (status) {
				case "A": return "var(--dgw-added)";
				case "D": return "var(--dgw-deleted)";
				case "U": return "var(--dgw-conflict)";
				case "R":
				case "C": return "var(--dgw-modified)";
				default: return "var(--dgw-modified)";
			}
		}
		/** Merge several commits' file lists by path for the multi-select detail view. */
		function mergeCommitFiles(groups) {
			const byPath = /* @__PURE__ */ new Map();
			for (const group of groups) for (const file of group) {
				const previous = byPath.get(file.path);
				if (previous === void 0) {
					byPath.set(file.path, file);
					continue;
				}
				byPath.set(file.path, {
					...file,
					additions: (previous.additions ?? 0) + (file.additions ?? 0),
					deletions: (previous.deletions ?? 0) + (file.deletions ?? 0),
					binary: previous.binary || file.binary
				});
			}
			return [...byPath.values()].sort((left, right) => left.path.localeCompare(right.path));
		}
		/** Copy text without surfacing a failure. */
		function copy$1(text) {
			if (typeof navigator === "undefined" || navigator.clipboard === void 0) return;
			navigator.clipboard.writeText(text).catch(() => void 0);
		}
		/** Render one commit's message, ref pills and authorship metadata. */
		function CommitMeta(props) {
			const detail = props.detail;
			return react.createElement(react.Fragment, null, react.createElement("div", { className: "dgw-msg" }, detail.message), react.createElement("div", { className: "dgw-detailRefs" }, ...refLabels(detail).map((label) => react.createElement("span", {
				key: label.text,
				className: label.tag ? "dgw-pill dgw-pill--tag" : "dgw-pill"
			}, label.text))), react.createElement("div", { className: "dgw-detailMeta" }, react.createElement("div", null, `作者 ${detail.author.name} <${detail.author.email}>，${formatWhen(detail.author.date)}`), detail.committer.date !== detail.author.date ? react.createElement("div", null, `提交于 ${formatWhen(detail.committer.date)}`) : null, detail.containedInBranches.length === 0 ? null : react.createElement("div", null, `在 ${detail.containedInBranches.length} 个分支中: ${detail.containedInBranches.join(", ")}`)));
		}
		/** Render one commit's changed-file list; the diff itself stays outside. */
		function CommitFiles(props) {
			return react.createElement(react.Fragment, null, react.createElement("div", { className: "dgw-sectionTitle" }, "更改的文件"), ...props.files.map((file) => react.createElement("div", {
				key: `${file.oldPath ?? ""}:${file.path}`,
				className: `dgw-fileRow${props.selectedFile === file.path ? " dgw-fileRow--active" : ""}`,
				onClick: () => props.onSelectFile(file.path),
				title: file.path
			}, react.createElement(FileIcon, { size: 14 }), react.createElement("span", { className: "dgw-filePath" }, file.path), react.createElement("span", {
				className: "dgw-fileStat",
				style: { color: statusColour$1(file.status) }
			}, file.status), file.binary ? react.createElement("span", { className: "dgw-fileStat" }, "二进制") : react.createElement("span", { className: "dgw-fileStat" }, react.createElement("span", { className: "dgw-fileStat--add" }, `+${String(file.additions ?? 0)}`), " ", react.createElement("span", { className: "dgw-fileStat--del" }, `-${String(file.deletions ?? 0)}`)))));
		}
		/** Render the commit-detail column. */
		function DetailPane(props) {
			if (props.detail === null) return react.createElement("div", { className: "dgw-detail" }, react.createElement("div", { className: "dgw-empty" }, react.createElement("div", { className: "dgw-emptyBox" }, react.createElement("div", null, props.loading ? "正在加载提交详情…" : "选择一个提交查看详情"))));
			const detail = props.detail;
			const multi = (props.selectedCount ?? 1) > 1 && props.mergedFiles !== void 0;
			const files = multi ? props.mergedFiles : detail.files;
			return react.createElement("div", { className: "dgw-detail" }, react.createElement("div", { className: "dgw-detailHead" }, multi ? react.createElement("span", { className: "dgw-hash" }, `${props.selectedCount ?? 0} 个提交`) : react.createElement(react.Fragment, null, react.createElement("span", { className: "dgw-hash" }, detail.shortOid), react.createElement("button", {
				className: "dgw-iconBtn",
				type: "button",
				title: "复制完整哈希",
				onClick: () => copy$1(detail.oid)
			}, react.createElement(CopyIcon, { size: 13 }))), react.createElement("span", { className: "dgw-spacer" }), react.createElement("span", { className: "dgw-meta" }, `${files.length} 个文件`)), react.createElement("div", { className: "dgw-detailScroll" }, multi ? react.createElement(react.Fragment, null, react.createElement("div", { className: "dgw-sectionTitle" }, "已选择的提交"), react.createElement("div", { className: "dgw-detailMeta" }, react.createElement("div", null, `共 ${props.selectedCount ?? 0} 个提交，合并后的文件如下`))) : react.createElement(CommitMeta, { detail }), react.createElement(CommitFiles, {
				files,
				selectedFile: props.selectedFile,
				onSelectFile: props.onSelectFile
			})), react.createElement(DiffView, {
				diff: props.diff,
				file: props.selectedFile,
				loading: props.diffLoading,
				mode: "unified"
			}));
		}
		// src/git-workspace/window/runtime.ts
		/** Route family shared with the Host half. */
		const ROUTE$1 = "/plugin-git-workspace";
		/** One failed round-trip, already decoded from the Host envelope. */
		var GitApiError = class extends Error {
			code;
			detail;
			constructor(code, message, detail) {
				super(message);
				this.name = "GitApiError";
				this.code = code;
				this.detail = detail;
			}
		};
		/** Chinese copy for the stable Host error codes. */
		const ERROR_COPY = {
			"git-not-found": "没有找到 git 可执行文件，请先安装 git。",
			"not-a-repository": "当前工作区不是 git 仓库。",
			"workspace-not-found": "找不到这个工作区，请刷新后重试。",
			"invalid-path": "路径无效或不在当前仓库内。",
			"invalid-ref": "分支或提交不存在，可能已被删除。",
			"invalid-request": "请求参数无效，请刷新后重试。",
			busy: "正在执行另一个 Git 操作，请稍候。",
			lock: "另一个 git 进程正在操作仓库（index.lock 存在）。",
			conflict: "操作产生冲突，请解决冲突后继续或中止。",
			"stash-conflict": "搁置内容与当前文件冲突：请解决冲突并暂存文件；该搁置仍保留，可稍后用「丢弃搁置」删除。",
			"nothing-to-commit": "没有要提交的内容。",
			"confirmation-required": "这个操作需要确认后才能执行。",
			"confirmation-mismatch": "确认信息与当前操作不匹配，请重新确认。",
			"branch-not-merged": "分支还有未合并的提交，确认删除请勾选强制删除。",
			"branch-checked-out": "不能删除当前已检出的分支，请先切换到其他分支。",
			"dirty-worktree": "工作区有未提交的更改，请先提交或搁置。",
			"no-upstream": "当前分支没有上游分支，请先设置跟踪。",
			"auth-required": "Git 认证失败：请先在终端配置 SSH key 或凭据。",
			"safe-directory": "仓库属主与当前用户不一致，请按提示配置 safe.directory。",
			network: "无法连接远端仓库，请检查网络后重试。",
			timeout: "操作超时，请检查网络或仓库大小后重试。",
			"push-rejected": "推送被拒绝：远端有新的提交，请先获取并合并。",
			"hook-failed": "提交被 Git 钩子阻止，请查看输出。",
			"detached-head": "当前处于分离 HEAD 状态，请先检出一个分支。",
			cancelled: "操作已取消；若已生效请刷新查看。",
			"unsupported-action": "这个操作尚未支持。",
			"parse-failed": "Host 无法解析 git 输出，请刷新后重试。",
			internal: "Host 内部错误，请重试；持续失败请查看 DSH 日志。"
		};
		/**
		* Localize one Host error code, falling back to the Host message.
		* @param code - stable error code.
		* @param fallback - Host message when the code is unknown.
		* @returns display text.
		*/
		function describeGitError(code, fallback) {
			return ERROR_COPY[code] ?? fallback;
		}
		/** Wait one beat between job polls. */
		function sleep(ms) {
			return new Promise((resolve) => setTimeout(resolve, ms));
		}
		/**
		* Follow a background job until it settles.
		* @param api - the Git window runtime.
		* @param id - job id.
		* @param onUpdate - called on every observed state.
		* @param signal - optional cancellation of the wait itself.
		* @returns the settled job view.
		*/
		async function waitForJob(api, id, onUpdate, signal) {
			let transportFailures = 0;
			for (;;) {
				if (signal?.aborted === true) throw new GitApiError("cancelled", "the job wait was cancelled");
				try {
					const view = await api.job(id, signal);
					onUpdate?.(view);
					if (view.status !== "running") return view;
					transportFailures = 0;
				} catch (error) {
					transportFailures += 1;
					if (transportFailures > 10) throw error;
				}
				await sleep(600);
			}
		}
		/** Whether a thrown value is an abort from a replaced request. */
		function isAbortError$2(error) {
			return typeof error === "object" && error !== null && error.name === "AbortError";
		}
		/** Build a query string, omitting undefined/empty values. */
		function queryString(params) {
			const search = new URLSearchParams();
			for (const [key, value] of Object.entries(params)) {
				if (value === void 0) continue;
				if (typeof value === "string" && value === "") continue;
				search.set(key, String(value));
			}
			const text = search.toString();
			return text === "" ? "" : `?${text}`;
		}
		/** GET one route and decode its envelope. */
		async function getJson(path, signal) {
			const init = {
				method: "GET",
				cache: "no-store"
			};
			if (signal !== void 0) init.signal = signal;
			const response = await fetch(new URL(path, document.baseURI), init);
			const text = await response.text();
			let body;
			try {
				body = text === "" ? void 0 : JSON.parse(text);
			} catch {
				throw new GitApiError("bad-response", `Host 返回了无法解析的响应（HTTP ${response.status}）`);
			}
			const envelope = body;
			if (envelope === void 0 || envelope.ok !== true) {
				const failure = envelope?.error;
				throw new GitApiError(typeof failure?.code === "string" ? failure.code : "bad-response", typeof failure?.message === "string" ? failure.message : `HTTP ${response.status}`, typeof failure?.detail === "string" ? failure.detail : void 0);
			}
			return envelope;
		}
		/** POST one route and decode its envelope. */
		async function postJson(path, body, signal) {
			const init = {
				method: "POST",
				cache: "no-store",
				headers: { "content-type": "application/json" },
				body: JSON.stringify(body)
			};
			if (signal !== void 0) init.signal = signal;
			const response = await fetch(new URL(path, document.baseURI), init);
			const text = await response.text();
			let decoded;
			try {
				decoded = text === "" ? void 0 : JSON.parse(text);
			} catch {
				throw new GitApiError("bad-response", `Host 返回了无法解析的响应（HTTP ${response.status}）`);
			}
			const envelope = decoded;
			if (envelope === void 0 || envelope.ok !== true) {
				const failure = envelope?.error;
				throw new GitApiError(typeof failure?.code === "string" ? failure.code : "bad-response", typeof failure?.message === "string" ? failure.message : `HTTP ${response.status}`, typeof failure?.detail === "string" ? failure.detail : void 0);
			}
			return envelope;
		}
		/** Build the live runtime over `fetch`. */
		function createGitWindowRuntime() {
			return {
				async snapshot(workspaceId, signal, sessionId) {
					return await getJson(`${ROUTE$1}/snapshot${queryString({
						workspaceId,
						sessionId
					})}`, signal);
				},
				async log(request, signal) {
					return await getJson(`${ROUTE$1}/log${queryString({
						workspaceId: request.workspaceId,
						sessionId: request.sessionId,
						ref: request.ref,
						limit: request.limit,
						skip: request.skip,
						query: request.query,
						author: request.author,
						since: request.since,
						until: request.until,
						file: request.file
					})}`, signal);
				},
				async commit(workspaceId, hash, signal, sessionId) {
					return await getJson(`${ROUTE$1}/commit${queryString({
						workspaceId,
						hash,
						sessionId
					})}`, signal);
				},
				async diff(request, signal) {
					return await getJson(`${ROUTE$1}/diff${queryString({
						workspaceId: request.workspaceId,
						sessionId: request.sessionId,
						hash: request.hash,
						from: request.from,
						file: request.file,
						staged: request.staged === true ? 1 : void 0,
						context: request.context ?? 3
					})}`, signal);
				},
				async pushPreview(workspaceId, signal, sessionId) {
					return await getJson(`${ROUTE$1}/push-preview${queryString({
						workspaceId,
						sessionId
					})}`, signal);
				},
				async confirm(action, signal) {
					return await postJson(`${ROUTE$1}/confirm`, action, signal);
				},
				async action(action, confirmToken, signal) {
					const body = confirmToken === void 0 ? action : {
						...action,
						confirm: confirmToken
					};
					return await postJson(`${ROUTE$1}/action`, body, signal);
				},
				async job(id, signal) {
					return (await getJson(`${ROUTE$1}/job${queryString({ id })}`, signal)).job;
				},
				async cancelJob(id, signal) {
					return (await postJson(`${ROUTE$1}/cancel`, { id }, signal)).job;
				}
			};
		}
		/**
		* Bind one Git runtime to a Session.
		*
		* Every round-trip then carries the Session id, so the Host prefers that
		* Session's current working tree (for example a linked worktree) over the
		* Workspace's main directory. The page keeps using the Workspace id for the
		* Workspace row and its label.
		* @param runtime - the Session-independent runtime.
		* @param sessionId - the Session this page renders for.
		* @returns a runtime whose requests are scoped to that Session.
		*/
		function scopeGitRuntimeToSession(runtime, sessionId) {
			return {
				snapshot: (workspaceId, signal) => runtime.snapshot(workspaceId, signal, sessionId),
				log: (request, signal) => runtime.log({
					...request,
					sessionId
				}, signal),
				commit: (workspaceId, hash, signal) => runtime.commit(workspaceId, hash, signal, sessionId),
				diff: (request, signal) => runtime.diff({
					...request,
					sessionId
				}, signal),
				pushPreview: (workspaceId, signal) => runtime.pushPreview(workspaceId, signal, sessionId),
				confirm: (action, signal) => runtime.confirm({
					...action,
					sessionId
				}, signal),
				action: (action, confirmToken, signal) => runtime.action({
					...action,
					sessionId
				}, confirmToken, signal),
				job: (id, signal) => runtime.job(id, signal),
				cancelJob: (id, signal) => runtime.cancelJob(id, signal)
			};
		}
		// src/git-workspace/window/branch.ts
		/**
		* Branch dialogs: create, rename and delete. They are presentation only; the
		* shell owns the action round-trip and the confirmation token for delete.
		*
		* @module dsh-session-map/git-workspace/window/branch
		*/
		/** Titles and confirm labels per operation. */
		const COPY$3 = {
			create: {
				title: "新建分支",
				confirm: "创建并检出"
			},
			rename: {
				title: "重命名分支",
				confirm: "重命名"
			},
			delete: {
				title: "删除分支",
				confirm: "删除"
			}
		};
		/** Render one branch dialog. */
		function BranchDialog(props) {
			const copy = COPY$3[props.prompt.kind];
			return react.createElement("div", { className: "dgw-modalBackdrop" }, react.createElement("div", {
				className: "dgw-modal",
				role: "dialog",
				"aria-label": copy.title
			}, react.createElement("div", { className: "dgw-modalTitle" }, copy.title), props.prompt.kind === "delete" ? react.createElement("div", { className: "dgw-modalText" }, `将删除分支 ${props.prompt.branch ?? ""}。未合并的分支默认会被 git 拒绝。`) : react.createElement(react.Fragment, null, react.createElement("label", { className: "dgw-fieldLabel" }, props.prompt.kind === "create" ? "新分支名" : "新名称"), react.createElement("input", {
				className: "dgw-input",
				value: props.value,
				autoFocus: true,
				onChange: (event) => props.onValue(event.target.value),
				placeholder: props.prompt.kind === "rename" ? props.prompt.branch ?? "" : "feature/my-branch",
				"aria-label": props.prompt.kind === "create" ? "新分支名" : "新名称"
			}), props.prompt.kind === "create" && props.prompt.start !== void 0 ? react.createElement("div", { className: "dgw-fieldLabel" }, `起点：${props.prompt.start}`) : null), props.prompt.kind === "delete" ? react.createElement("label", { className: "dgw-label" }, react.createElement("input", {
				type: "checkbox",
				checked: props.force,
				onChange: (event) => props.onForce(event.target.checked)
			}), "强制删除未合并的分支（-D）") : null, props.error === null ? null : react.createElement("div", { className: "dgw-inlineError" }, describeGitError(props.error.code, props.error.message)), react.createElement("div", { className: "dgw-modalActions" }, react.createElement("button", {
				className: "dgw-btn",
				type: "button",
				onClick: props.onCancel,
				disabled: props.busy
			}, "取消"), react.createElement("button", {
				className: props.prompt.kind === "delete" ? "dgw-btn dgw-btn--danger" : "dgw-btn dgw-btn--primary",
				type: "button",
				onClick: props.onConfirm,
				disabled: props.busy
			}, copy.confirm))));
		}
		// src/git-workspace/window/history.ts
		/**
		* Reset and tag dialogs: presentation only. The shell owns the confirmation
		* token for reset and the action round-trip for both.
		*
		* @module dsh-session-map/git-workspace/window/history
		*/
		/** Render the tag-creation dialog. */
		function TagDialog(props) {
			return react.createElement("div", { className: "dgw-modalBackdrop" }, react.createElement("div", {
				className: "dgw-modal",
				role: "dialog",
				"aria-label": "创建标签"
			}, react.createElement("div", { className: "dgw-modalTitle" }, "创建标签"), react.createElement("div", { className: "dgw-modalText" }, `在提交 ${props.hash.slice(0, 8)} 上创建一个轻量标签。`), react.createElement("input", {
				className: "dgw-input",
				value: props.value,
				autoFocus: true,
				placeholder: "v1.0.0",
				onChange: (event) => props.onValue(event.target.value),
				"aria-label": "标签名"
			}), props.error === null ? null : react.createElement("div", { className: "dgw-inlineError" }, describeGitError(props.error.code, props.error.message)), react.createElement("div", { className: "dgw-modalActions" }, react.createElement("button", {
				className: "dgw-btn",
				type: "button",
				onClick: props.onCancel,
				disabled: props.busy
			}, "取消"), react.createElement("button", {
				className: "dgw-btn dgw-btn--primary",
				type: "button",
				onClick: props.onConfirm,
				disabled: props.busy
			}, "创建"))));
		}
		/** Render the tag-deletion confirmation. */
		function TagDeleteDialog(props) {
			return react.createElement("div", { className: "dgw-modalBackdrop" }, react.createElement("div", {
				className: "dgw-modal",
				role: "alertdialog",
				"aria-label": "删除标签"
			}, react.createElement("div", { className: "dgw-modalTitle" }, "删除标签"), react.createElement("div", { className: "dgw-modalText" }, `将删除标签 ${props.name}。本地删除不会影响远端，除非另行推送删除。`), props.error === null ? null : react.createElement("div", { className: "dgw-inlineError" }, describeGitError(props.error.code, props.error.message)), react.createElement("div", { className: "dgw-modalActions" }, react.createElement("button", {
				className: "dgw-btn",
				type: "button",
				onClick: props.onCancel,
				disabled: props.busy
			}, "取消"), react.createElement("button", {
				className: "dgw-btn dgw-btn--danger",
				type: "button",
				onClick: props.onConfirm,
				disabled: props.busy
			}, "删除标签"))));
		}
		/** Render the forced-push confirmation. */
		function ForcePushDialog(props) {
			return react.createElement("div", { className: "dgw-modalBackdrop" }, react.createElement("div", {
				className: "dgw-modal",
				role: "alertdialog",
				"aria-label": "强制推送"
			}, react.createElement("div", { className: "dgw-modalTitle" }, "强制推送（--force-with-lease）"), react.createElement("div", { className: "dgw-modalText" }, `将用本地 ${props.branch} 覆盖远端同名分支。若远端已有他人的新提交，lease 校验会拒绝本次推送；否则远端历史会被改写，影响其他协作者。`), props.error === null ? null : react.createElement("div", { className: "dgw-inlineError" }, describeGitError(props.error.code, props.error.message)), react.createElement("div", { className: "dgw-modalActions" }, react.createElement("button", {
				className: "dgw-btn",
				type: "button",
				onClick: props.onCancel,
				disabled: props.busy
			}, "取消"), react.createElement("button", {
				className: "dgw-btn dgw-btn--danger",
				type: "button",
				onClick: props.onConfirm,
				disabled: props.busy
			}, "强制推送"))));
		}
		/** Render the reset dialog. */
		function ResetDialog(props) {
			return react.createElement("div", { className: "dgw-modalBackdrop" }, react.createElement("div", {
				className: "dgw-modal",
				role: "dialog",
				"aria-label": "重置当前分支"
			}, react.createElement("div", { className: "dgw-modalTitle" }, "重置当前分支"), react.createElement("div", { className: "dgw-modalText" }, `把当前分支重置到 ${props.hash.slice(0, 8)}。`), react.createElement("select", {
				className: "dgw-select",
				value: props.mode,
				onChange: (event) => props.onMode(event.target.value),
				"aria-label": "重置模式"
			}, react.createElement("option", { value: "soft" }, "Soft：移动 HEAD，保留暂存区和工作区"), react.createElement("option", { value: "mixed" }, "Mixed：移动 HEAD，保留工作区，清空暂存区"), react.createElement("option", { value: "hard" }, "Hard：移动 HEAD，丢弃暂存区和工作区更改")), props.mode === "hard" ? react.createElement("div", { className: "dgw-inlineError" }, "Hard 模式会丢失未提交的更改，此操作不可撤销。") : null, props.error === null ? null : react.createElement("div", { className: "dgw-inlineError" }, describeGitError(props.error.code, props.error.message)), react.createElement("div", { className: "dgw-modalActions" }, react.createElement("button", {
				className: "dgw-btn",
				type: "button",
				onClick: props.onCancel,
				disabled: props.busy
			}, "取消"), react.createElement("button", {
				className: props.mode === "hard" ? "dgw-btn dgw-btn--danger" : "dgw-btn dgw-btn--primary",
				type: "button",
				onClick: props.onConfirm,
				disabled: props.busy
			}, "重置"))));
		}
		// src/git-workspace/window/update-dialog.ts
		/**
		* The "update current branch" dialog: choose merge vs rebase, optionally stop
		* asking, and jump to the existing destructive-reset flow.
		*
		* @module dsh-session-map/git-workspace/window/update-dialog
		*/
		/** Browser-local key for the update preference. */
		const UPDATE_PREF_KEY = "dsh.git-window.updateMode";
		/** Default preference: merge. */
		const DEFAULT_UPDATE_MODE = "merge";
		/** Read the last chosen mode; a denied or malformed store falls back to merge. */
		function readUpdateMode() {
			if (typeof localStorage === "undefined") return DEFAULT_UPDATE_MODE;
			try {
				const raw = localStorage.getItem(UPDATE_PREF_KEY);
				if (raw === null) return DEFAULT_UPDATE_MODE;
				if (raw === "rebase" || raw === "merge") return raw;
				return JSON.parse(raw).mode === "rebase" ? "rebase" : "merge";
			} catch {
				return DEFAULT_UPDATE_MODE;
			}
		}
		/** Persist the last chosen mode; denial is not an error. */
		function writeUpdateMode(mode) {
			if (typeof localStorage === "undefined") return;
			try {
				localStorage.setItem(UPDATE_PREF_KEY, mode);
			} catch {}
		}
		/** Render IDEA-style update options. */
		function UpdateDialog(props) {
			return react.createElement("div", { className: "dgw-modalBackdrop" }, react.createElement("div", {
				className: "dgw-modal",
				role: "dialog",
				"aria-label": "更新当前分支"
			}, react.createElement("div", { className: "dgw-modalTitle" }, "更新当前分支"), react.createElement("div", { className: "dgw-modalText" }, "先下载远端状态，再把上游的传入更改应用到当前分支。"), react.createElement("label", { className: "dgw-choice" }, react.createElement("input", {
				type: "radio",
				name: "dgw-update-mode",
				checked: props.mode === "merge",
				onChange: () => props.onMode("merge")
			}), "将传入更改合并到当前分支"), react.createElement("label", { className: "dgw-choice" }, react.createElement("input", {
				type: "radio",
				name: "dgw-update-mode",
				checked: props.mode === "rebase",
				onChange: () => props.onMode("rebase")
			}), "在传入更改上变基当前分支"), react.createElement("div", { className: "dgw-modalActions" }, react.createElement("button", {
				className: "dgw-btn",
				type: "button",
				title: props.canReset ? "把当前分支硬重置到上游远端" : "当前分支没有可用的上游远端",
				disabled: props.busy || !props.canReset,
				onClick: props.onReset
			}, "重置到远程分支…"), react.createElement("button", {
				className: "dgw-btn",
				type: "button",
				onClick: props.onCancel,
				disabled: props.busy
			}, "取消"), react.createElement("button", {
				className: "dgw-btn dgw-btn--primary",
				type: "button",
				onClick: props.onConfirm,
				disabled: props.busy
			}, "确定"))));
		}
		// src/git-workspace/window/push-layout.ts
		/**
		* 推送预览对话框的分档。
		*
		* 宽档是 IDEA 式三块：左侧映射与提交列表、右侧文件树、底部提交信息。窄档把三块竖着叠起来，拖动分隔条不再出现。
		*
		* @module dsh-session-map/git-workspace/window/push-layout
		*/
		/**
		* 按对话框宽度选排法。
		* @param width - 对话框自身的宽度，单位像素。
		* @returns `stacked` 表示单列竖排。
		*/
		function pushPaneMode(width) {
			return width < 720 ? "stacked" : "wide";
		}
		// src/git-workspace/window/push-dialog.ts
		/**
		* Push preview dialog: what would be sent to the upstream, shown before the
		* push job starts.
		*
		* @module dsh-session-map/git-workspace/window/push-dialog
		*/
		/** Render one push-preview row's stat summary. */
		function fileStats(additions, deletions, binary) {
			if (binary) return "二进制";
			return `+${additions ?? 0} −${deletions ?? 0}`;
		}
		/** IDEA-style local author timestamp. */
		function formatCommitDate(value) {
			const date = new Date(value);
			if (Number.isNaN(date.getTime())) return value;
			return date.toLocaleString("zh-CN", { hour12: false });
		}
		/** Browser-local key for the push dialog's pane sizes. */
		const PUSH_LAYOUT_KEY = "dsh.git-window.pushLayout";
		/** Bounds for the left commit column and the bottom message pane. */
		const LEFT_MIN = 200;
		const LEFT_MAX = 460;
		const MESSAGE_MIN = 120;
		const MESSAGE_MAX = 420;
		/** Clamp one pane dimension. */
		function clampPane(value, min, max) {
			return Math.min(Math.max(min, Math.round(value)), max);
		}
		/** Read the saved pane sizes; a missing or denied store answers defaults. */
		function readPushLayout() {
			const fallback = {
				left: 280,
				message: 220
			};
			if (typeof localStorage === "undefined") return fallback;
			try {
				const raw = localStorage.getItem(PUSH_LAYOUT_KEY);
				if (raw === null) return fallback;
				const parsed = JSON.parse(raw);
				return {
					left: typeof parsed.left === "number" ? clampPane(parsed.left, LEFT_MIN, LEFT_MAX) : fallback.left,
					message: typeof parsed.message === "number" ? clampPane(parsed.message, MESSAGE_MIN, MESSAGE_MAX) : fallback.message
				};
			} catch {
				return fallback;
			}
		}
		/** Persist the push dialog's pane sizes. */
		function writePushLayout(layout) {
			if (typeof localStorage === "undefined") return;
			try {
				localStorage.setItem(PUSH_LAYOUT_KEY, JSON.stringify(layout));
			} catch {}
		}
		/** Build a directory tree from the preview's flat file list. */
		function buildPreviewTree(files) {
			const root = {
				name: "",
				path: "",
				folders: /* @__PURE__ */ new Map(),
				files: []
			};
			for (const file of files) {
				const parts = file.path.split("/");
				let node = root;
				for (let index = 0; index < parts.length - 1; index += 1) {
					const name = parts[index];
					const path = node.path === "" ? name : `${node.path}/${name}`;
					let child = node.folders.get(name);
					if (child === void 0) {
						child = {
							name,
							path,
							folders: /* @__PURE__ */ new Map(),
							files: []
						};
						node.folders.set(name, child);
					}
					node = child;
				}
				node.files.push(file);
			}
			return root;
		}
		/** Total files under one preview folder. */
		function countPreviewFiles(folder) {
			let total = folder.files.length;
			for (const child of folder.folders.values()) total += countPreviewFiles(child);
			return total;
		}
		/** Render one folder's children, indented by depth. */
		function renderPreviewFolder(folder, depth) {
			const rows = [];
			for (const child of [...folder.folders.values()].sort((a, b) => a.name.localeCompare(b.name))) {
				rows.push(react.createElement("div", {
					className: "dgw-pushFolder",
					key: `d:${child.path}`,
					style: { paddingLeft: 8 + depth * 14 }
				}, react.createElement(FolderIcon, { size: 13 }), react.createElement("span", { className: "dgw-pushFolderName" }, child.name), react.createElement("span", { className: "dgw-meta" }, `${countPreviewFiles(child)} 个文件`)));
				rows.push(...renderPreviewFolder(child, depth + 1));
			}
			for (const file of [...folder.files].sort((a, b) => a.path.localeCompare(b.path))) rows.push(react.createElement("div", {
				className: "dgw-pushFile",
				key: file.path,
				style: { paddingLeft: 8 + depth * 14 },
				title: file.path
			}, react.createElement(FileIcon, { size: 13 }), react.createElement("span", { className: "dgw-pushFileStatus" }, file.status), react.createElement("span", { className: "dgw-pushFilePath" }, file.path.split("/").pop() ?? file.path), react.createElement("span", { className: "dgw-meta" }, fileStats(file.additions, file.deletions, file.binary))));
			return rows;
		}
		/** Merge several commits' file lists by path (multi-select preview). */
		function mergeFileGroups(groups) {
			const byPath = /* @__PURE__ */ new Map();
			for (const group of groups) for (const file of group) {
				const previous = byPath.get(file.path);
				if (previous === void 0) {
					byPath.set(file.path, file);
					continue;
				}
				byPath.set(file.path, {
					...file,
					additions: (previous.additions ?? 0) + (file.additions ?? 0),
					deletions: (previous.deletions ?? 0) + (file.deletions ?? 0),
					binary: previous.binary || file.binary
				});
			}
			return [...byPath.values()].sort((left, right) => left.path.localeCompare(right.path));
		}
		/** Render the push preview. */
		function PushDialog(props) {
			const target = props.upstream ?? `${props.remote ?? "origin"}/${props.branch}`;
			const createsUpstream = props.upstream === null;
			const [selectedOids, setSelectedOids] = react.useState(/* @__PURE__ */ new Set());
			const [anchorOid, setAnchorOid] = react.useState(null);
			const [details, setDetails] = react.useState(/* @__PURE__ */ new Map());
			const [detailLoading, setDetailLoading] = react.useState(/* @__PURE__ */ new Set());
			const [detailError, setDetailError] = react.useState(null);
			const [commitsOpen, setCommitsOpen] = react.useState(true);
			const [layout, setLayout] = react.useState(() => readPushLayout());
			const layoutRef = react.useRef(layout);
			layoutRef.current = layout;
			const measured = useElementWidth(props.width);
			const stacked = pushPaneMode(measured.width) === "stacked";
			const coarse = useCoarsePointer();
			const drag = react.useRef(null);
			react.useEffect(() => {
				const move = (event) => {
					const active = drag.current;
					if (active === null) return;
					if (active.kind === "left") {
						const next = clampPane(active.base + (event.clientX - active.start), LEFT_MIN, LEFT_MAX);
						setLayout((previous) => ({
							...previous,
							left: next
						}));
					} else {
						const next = clampPane(active.base + (active.start - event.clientY), MESSAGE_MIN, MESSAGE_MAX);
						setLayout((previous) => ({
							...previous,
							message: next
						}));
					}
				};
				const up = () => {
					if (drag.current === null) return;
					drag.current = null;
					document.body.style.userSelect = "";
					writePushLayout(layoutRef.current);
				};
				window.addEventListener("pointermove", move);
				window.addEventListener("pointerup", up);
				return () => {
					window.removeEventListener("pointermove", move);
					window.removeEventListener("pointerup", up);
					document.body.style.userSelect = "";
				};
			}, []);
			const startDrag = (kind, event) => {
				event.preventDefault();
				document.body.style.userSelect = "none";
				drag.current = {
					kind,
					start: kind === "left" ? event.clientX : event.clientY,
					base: kind === "left" ? layout.left : layout.message
				};
			};
			const ensureDetails = (oids) => {
				const missing = oids.filter((oid) => !details.has(oid) && !detailLoading.has(oid));
				if (missing.length === 0) return;
				setDetailLoading((previous) => {
					const next = new Set(previous);
					for (const oid of missing) next.add(oid);
					return next;
				});
				for (const oid of missing) props.loadCommit(oid).then((detail) => {
					setDetails((previous) => {
						const next = new Map(previous);
						next.set(oid, detail);
						return next;
					});
				}).catch((error) => {
					setDetailError(error instanceof Error ? error.message : String(error));
				}).finally(() => {
					setDetailLoading((previous) => {
						const next = new Set(previous);
						next.delete(oid);
						return next;
					});
				});
			};
			const showAll = () => {
				setSelectedOids(/* @__PURE__ */ new Set());
				setAnchorOid(null);
				setDetailError(null);
			};
			const selectSingle = (oid) => {
				setSelectedOids(/* @__PURE__ */ new Set([oid]));
				setAnchorOid(oid);
				setDetailError(null);
				ensureDetails([oid]);
			};
			const toggleCommit = (oid) => {
				setSelectedOids((previous) => {
					const next = new Set(previous);
					if (next.has(oid)) next.delete(oid);
					else next.add(oid);
					return next;
				});
				setAnchorOid(oid);
				setDetailError(null);
				ensureDetails([oid]);
			};
			const selectRange = (oid) => {
				const commits = props.preview?.commits ?? [];
				const to = commits.findIndex((commit) => commit.oid === oid);
				const from = anchorOid === null ? -1 : commits.findIndex((commit) => commit.oid === anchorOid);
				if (to < 0 || from < 0) {
					selectSingle(oid);
					return;
				}
				const low = Math.min(from, to);
				const high = Math.max(from, to);
				const ids = commits.slice(low, high + 1).map((commit) => commit.oid);
				setSelectedOids(new Set(ids));
				setDetailError(null);
				ensureDetails(ids);
			};
			const onCommitClick = (oid, event) => {
				if (coarse) {
					toggleCommit(oid);
					return;
				}
				if (event.shiftKey) selectRange(oid);
				else if (event.ctrlKey || event.metaKey) toggleCommit(oid);
				else selectSingle(oid);
			};
			const selectedList = [...selectedOids];
			const singleOid = selectedList.length === 1 ? selectedList[0] : null;
			const singleDetail = singleOid === null ? null : details.get(singleOid) ?? null;
			const selectionLoading = selectedList.some((oid) => detailLoading.has(oid));
			const files = selectedList.length === 0 ? props.preview?.files ?? [] : selectedList.length === 1 ? singleDetail?.files ?? [] : mergeFileGroups(selectedList.map((oid) => details.get(oid)?.files ?? []));
			const fileTree = buildPreviewTree(files);
			const filesTitle = selectedList.length === 0 ? `全部变更（${props.preview?.files.length ?? 0}）` : selectedList.length === 1 ? `提交 ${singleDetail?.shortOid ?? singleOid?.slice(0, 7) ?? ""} 的文件（${files.length}）` : `所选 ${selectedList.length} 个提交的文件（${files.length}）`;
			const selectedCommit = singleOid === null ? null : props.preview?.commits.find((commit) => commit.oid === singleOid) ?? null;
			const selectedSubject = selectedCommit?.subject ?? singleDetail?.subject ?? "";
			const fullMessage = singleDetail?.message ?? selectedCommit?.subject ?? "";
			const bodyText = selectedSubject !== "" && fullMessage.startsWith(selectedSubject) ? fullMessage.slice(selectedSubject.length).trimStart() : fullMessage;
			const commitAuthor = singleDetail?.author ?? selectedCommit?.author ?? null;
			const commitRows = (props.preview?.commits ?? []).map((commit) => react.createElement("div", {
				className: "dgw-pushCommit" + (selectedOids.has(commit.oid) ? " dgw-pushCommit--active" : ""),
				key: commit.oid,
				title: coarse ? "点按切换这个提交是否推送" : `${commit.subject}（Ctrl 点选、Shift 连选）`,
				onClick: (event) => onCommitClick(commit.oid, event)
			}, coarse ? react.createElement("span", {
				className: "dgw-checkbox",
				"data-checked": selectedOids.has(commit.oid) ? "true" : "false",
				"aria-hidden": true
			}, selectedOids.has(commit.oid) ? "✓" : "") : null, react.createElement("span", { className: "dgw-pushSubject" }, commit.subject), react.createElement("span", { className: "dgw-meta" }, commit.author.name)));
			const leftPane = react.createElement("div", stacked ? { className: "dgw-pushLeft dgw-pushLeft--stacked" } : {
				className: "dgw-pushLeft",
				style: {
					width: layout.left,
					flexBasis: layout.left
				}
			}, react.createElement("div", {
				className: "dgw-pushMapping" + (selectedOids.size === 0 ? " dgw-pushMapping--active" : ""),
				onClick: showAll,
				title: "查看全部待推送文件"
			}, react.createElement("button", {
				className: "dgw-pushBranchToggle",
				type: "button",
				"data-open": commitsOpen,
				"aria-label": commitsOpen ? "收起提交列表" : "展开提交列表",
				onClick: (event) => {
					event.stopPropagation();
					setCommitsOpen((open) => !open);
				}
			}, react.createElement(ChevronIcon, { size: 12 })), react.createElement("span", { className: "dgw-pushMappingText" }, `${props.branch} → ${target}`, createsUpstream ? "（将建立上游跟踪）" : ""), react.createElement("span", { className: "dgw-meta" }, `${props.preview?.commits.length ?? 0} 个提交`)), coarse ? react.createElement("div", { className: "dgw-pushHint" }, "点按提交逐条选择；点「映射行」回到全部变更") : null, createsUpstream ? react.createElement("div", { className: "dgw-pushEmpty" }, "当前分支还没有上游，无法预览待推送提交") : commitsOpen ? react.createElement("div", { className: "dgw-pushCommits" }, ...commitRows) : null, props.preview !== null && props.preview.truncated ? react.createElement("div", { className: "dgw-meta" }, "提交较多，仅显示最近 100 条") : null);
			const filesSection = react.createElement("div", { className: "dgw-pushFilesSection" }, react.createElement("div", { className: "dgw-pushSectionHead" }, filesTitle), selectionLoading ? react.createElement("div", { className: "dgw-pushEmpty" }, "正在读取提交文件…") : detailError === null ? react.createElement("div", { className: "dgw-pushFiles" }, ...renderPreviewFolder(fileTree, 0)) : react.createElement("div", { className: "dgw-inlineError" }, detailError));
			const messageSection = singleOid === null ? null : react.createElement("div", stacked ? { className: "dgw-pushMessage dgw-pushMessage--stacked" } : {
				className: "dgw-pushMessage",
				style: {
					height: layout.message,
					flexBasis: layout.message
				}
			}, react.createElement("div", { className: "dgw-pushSectionHead" }, "提交信息"), detailLoading.has(singleOid) ? react.createElement("div", { className: "dgw-pushEmpty" }, "正在读取提交信息…") : react.createElement(react.Fragment, null, react.createElement("div", { className: "dgw-pushMessageHead" }, selectedSubject), bodyText === "" ? null : react.createElement("div", { className: "dgw-pushMessageBody" }, bodyText), react.createElement("div", { className: "dgw-pushMessageMeta" }, singleDetail?.shortOid ?? singleOid.slice(0, 7), commitAuthor === null ? "" : ` 作者 ${commitAuthor.name} <${commitAuthor.email}>`, commitAuthor === null ? "" : `, ${formatCommitDate(commitAuthor.date)}`)));
			const body = props.preview === null || props.loading ? null : stacked ? react.createElement("div", { className: "dgw-pushBody dgw-pushBody--stacked" }, leftPane, filesSection, messageSection) : react.createElement("div", { className: "dgw-pushBody" }, leftPane, react.createElement("div", {
				className: "dgw-pushVSplit",
				role: "separator",
				"aria-orientation": "vertical",
				title: "拖动调整左右宽度",
				onPointerDown: (event) => startDrag("left", event)
			}), react.createElement("div", { className: "dgw-pushRight" }, filesSection, singleOid === null ? null : react.createElement("div", {
				className: "dgw-pushHSplit",
				role: "separator",
				"aria-orientation": "horizontal",
				title: "拖动调整提交信息高度",
				onPointerDown: (event) => startDrag("message", event)
			}), messageSection));
			return react.createElement("div", { className: "dgw-modalBackdrop" }, react.createElement("div", {
				className: "dgw-modal dgw-pushModal" + (stacked ? " dgw-pushModal--stacked" : ""),
				role: "dialog",
				"aria-label": "推送当前分支",
				ref: measured.ref
			}, react.createElement("div", { className: "dgw-pushTitle" }, react.createElement("span", { className: "dgw-pushTitleText" }, "推送当前分支"), react.createElement("button", {
				className: "dgw-iconBtn dgw-pushClose",
				type: "button",
				title: "关闭",
				"aria-label": "关闭",
				disabled: props.busy,
				onClick: props.onCancel
			}, react.createElement(CloseIcon, { size: 14 }))), props.loading ? react.createElement("div", { className: "dgw-loading" }, "正在计算待推送提交…") : null, props.error === null ? null : react.createElement("div", { className: "dgw-inlineError" }, props.error), body, react.createElement("div", { className: "dgw-pushFooter" }, props.canForce ? react.createElement("label", { className: "dgw-choice" }, react.createElement("input", {
				type: "checkbox",
				checked: props.force,
				onChange: (event) => props.onForce(event.target.checked)
			}), "强制推送（--force-with-lease，会再次确认）") : null, react.createElement("span", { className: "dgw-spacer" }), react.createElement("button", {
				className: "dgw-btn",
				type: "button",
				onClick: props.onCancel,
				disabled: props.busy
			}, "取消"), react.createElement("button", {
				className: props.force ? "dgw-btn dgw-btn--danger" : "dgw-btn dgw-btn--primary",
				type: "button",
				onClick: props.onPush,
				disabled: props.busy || props.loading || props.preview === null
			}, props.force ? "强制推送" : "推送"))));
		}
		// src/git-workspace/window/commit.ts
		/**
		* Commit pane: staging, discarding and committing with server-enforced
		* confirmation. The pane never runs a git command itself; every control is a
		* round-trip that returns the command receipts the console shows.
		*
		* @module dsh-session-map/git-workspace/window/commit
		*/
		/** Normalize one thrown value. */
		function asApiError(error) {
			return error instanceof GitApiError ? error : new GitApiError("internal", error instanceof Error ? error.message : String(error));
		}
		/** Status colour for one change row. */
		function statusColour(entry) {
			switch (entry.status) {
				case "A": return "var(--dgw-added)";
				case "D": return "var(--dgw-deleted)";
				case "U": return "var(--dgw-conflict)";
				case "?": return "var(--dgw-untracked)";
				default: return "var(--dgw-modified)";
			}
		}
		/**
		* Row label for one change: the last path segment. Git reports an untracked
		* directory collected with `--untracked-files=normal` as `dir/`, whose last
		* segment is empty — taking it verbatim would render a nameless row.
		*/
		function changeName(path) {
			const name = path.replace(/\/+$/, "").split("/").pop() ?? "";
			return name === "" ? path : name;
		}
		/** Build a directory tree for one section's rows. */
		function buildChangeTree(rows) {
			const root = {
				name: "",
				path: "",
				dirs: /* @__PURE__ */ new Map(),
				files: []
			};
			for (const entry of rows) {
				const parts = entry.path.split("/");
				let node = root;
				for (let index = 0; index < parts.length - 1; index += 1) {
					const name = parts[index];
					const path = node.path === "" ? name : `${node.path}/${name}`;
					let child = node.dirs.get(name);
					if (child === void 0) {
						child = {
							name,
							path,
							dirs: /* @__PURE__ */ new Map(),
							files: []
						};
						node.dirs.set(name, child);
					}
					node = child;
				}
				node.files.push(entry);
			}
			const sort = (node) => {
				node.files.sort((left, right) => left.path.localeCompare(right.path));
				for (const child of node.dirs.values()) sort(child);
			};
			sort(root);
			return {
				files: root.files,
				dirs: [...root.dirs.values()]
			};
		}
		/** Every directory path referenced by one change set, for expand/collapse-all. */
		function allChangeDirPaths(rows) {
			const paths = /* @__PURE__ */ new Set();
			for (const entry of rows) {
				const parts = entry.path.split("/");
				let prefix = "";
				for (let index = 0; index < parts.length - 1; index += 1) {
					prefix = prefix === "" ? parts[index] : `${prefix}/${parts[index]}`;
					paths.add(prefix);
				}
			}
			return [...paths];
		}
		/** Count total files under one directory node (including nested directories). */
		function countFiles(node) {
			let total = node.files.length;
			for (const child of node.dirs.values()) total += countFiles(child);
			return total;
		}
		/** IDEA-style single-child chains collapsed into one row. */
		function compactDir(node) {
			let current = node;
			let label = node.name;
			while (current.files.length === 0 && current.dirs.size === 1) {
				const only = [...current.dirs.values()][0];
				if (only === void 0) break;
				label += `/${only.name}`;
				current = only;
			}
			return {
				node: current,
				label
			};
		}
		/** One guide line per nesting level. */
		function depthGuides(depth, prefix) {
			return Array.from({ length: depth }, (_, index) => react.createElement("span", {
				className: "dgw-changeGuide",
				key: `${prefix}-g${index}`
			}));
		}
		/** Render one change row. */
		function changeRow(entry, checked, disabled, onToggle, onDiscard, options) {
			const activate = options.onSelect ?? onToggle;
			const depth = options.depth ?? 0;
			const classes = ["dgw-changeRow", options.selected ? "dgw-changeRow--active" : ""].filter((part) => part !== "").join(" ");
			const fullPath = entry.oldPath === void 0 ? entry.path : `${entry.oldPath} → ${entry.path}`;
			const label = options.label ?? fullPath;
			const checkbox = options.onSelect === void 0 ? react.createElement("span", {
				className: "dgw-checkbox",
				"data-checked": checked,
				"aria-hidden": true
			}, checked ? "✓" : "") : react.createElement("button", {
				className: "dgw-checkbox dgw-checkbox--button",
				type: "button",
				"data-checked": checked,
				"aria-pressed": checked,
				title: checked ? "取消暂存" : "暂存",
				"aria-label": checked ? "取消暂存" : "暂存",
				onClick: (event) => {
					event.stopPropagation();
					onToggle();
				}
			}, checked ? "✓" : "");
			return react.createElement("div", {
				key: `${entry.group}:${entry.path}`,
				className: classes,
				style: { paddingLeft: 14 },
				onClick: disabled ? void 0 : activate,
				title: fullPath
			}, ...depthGuides(depth, entry.path), checkbox, react.createElement(FileIcon, { size: 13 }), react.createElement("span", { className: "dgw-changePath" }, label), react.createElement("span", {
				className: "dgw-changeStatus",
				style: { color: statusColour(entry) }
			}, entry.status), onDiscard === void 0 ? null : react.createElement("button", {
				className: "dgw-discard",
				type: "button",
				title: "丢弃更改…",
				onClick: (event) => {
					event.stopPropagation();
					onDiscard();
				}
			}, "丢弃…"));
		}
		/** Render the commit tab. */
		function CommitPane(props) {
			const { runtime, workspaceId, snapshot, onChanged } = props;
			const [message, setMessage] = react.useState("");
			const [amend, setAmend] = react.useState(false);
			const [busy, setBusy] = react.useState(false);
			const [error, setError] = react.useState(null);
			const [discardRequest, setDiscardRequest] = react.useState(null);
			const [dropStashPending, setDropStashPending] = react.useState(false);
			const [collapsedDirs, setCollapsedDirs] = react.useState({});
			const [collapsedSections, setCollapsedSections] = react.useState({});
			const changeFolderPaths = allChangeDirPaths(snapshot.changes);
			const expandAllDirs = () => setCollapsedDirs({});
			const collapseAllDirs = () => {
				setCollapsedDirs(Object.fromEntries(changeFolderPaths.map((path) => [path, true])));
			};
			const staged = snapshot.changes.filter((entry) => entry.group === "staged");
			const unstaged = snapshot.changes.filter((entry) => entry.group === "unstaged");
			const untracked = snapshot.changes.filter((entry) => entry.group === "untracked");
			const conflicts = snapshot.changes.filter((entry) => entry.group === "conflict");
			const clean = staged.length + unstaged.length + untracked.length + conflicts.length === 0;
			const run = async (action, confirmToken) => {
				setBusy(true);
				setError(null);
				try {
					await runtime.action(action, confirmToken);
					onChanged();
					return true;
				} catch (failure) {
					setError(asApiError(failure));
					return false;
				} finally {
					setBusy(false);
				}
			};
			const toggle = async (entry) => {
				if (busy) return;
				if (entry.group === "staged") await run({
					kind: "unstage",
					workspaceId,
					paths: [entry.path]
				});
				else if (entry.group === "unstaged" || entry.group === "untracked") await run({
					kind: "stage",
					workspaceId,
					paths: [entry.path]
				});
			};
			const requestDiscard = (entry) => {
				if (entry.group === "untracked") setDiscardRequest({
					tracked: [],
					untracked: [entry.path],
					label: entry.path
				});
				else if (entry.group === "unstaged") setDiscardRequest({
					tracked: [entry.path],
					untracked: [],
					label: entry.path
				});
			};
			const confirmDiscard = async () => {
				const request = discardRequest;
				if (request === null) return;
				setBusy(true);
				setError(null);
				try {
					const action = {
						kind: "discard",
						workspaceId,
						tracked: request.tracked,
						untracked: request.untracked
					};
					const confirmation = await runtime.confirm(action);
					await runtime.action(action, confirmation.token);
					setDiscardRequest(null);
					onChanged();
				} catch (failure) {
					setError(asApiError(failure));
				} finally {
					setBusy(false);
				}
			};
			const commit = async (push) => {
				const text = message.trim();
				if (text === "" || busy) return;
				const action = {
					kind: "commit",
					workspaceId,
					message: text,
					amend
				};
				setBusy(true);
				setError(null);
				try {
					await runtime.action(action);
					if (push) {
						const branch = snapshot.head.branch;
						if (branch === null) throw new GitApiError("detached-head", "HEAD is detached");
						const remote = snapshot.remotes[0]?.name;
						const needsUpstream = snapshot.head.upstream === null;
						if (needsUpstream && remote === void 0) throw new GitApiError("no-upstream", "no remote is configured");
						await runtime.action({
							kind: "push",
							workspaceId,
							...needsUpstream && remote !== void 0 ? {
								remote,
								branch,
								setUpstream: true
							} : {}
						}).then(async (result) => {
							if (result.job === void 0) return;
							const settled = await waitForJob(runtime, result.job.id);
							if (settled.status === "failed") throw new GitApiError(settled.error?.code ?? "internal", settled.error?.message ?? "the push failed", settled.error?.detail);
							if (settled.status === "cancelled") throw new GitApiError("cancelled", "推送已取消");
						});
					}
					setMessage("");
					setAmend(false);
					onChanged();
				} catch (failure) {
					setError(asApiError(failure));
				} finally {
					setBusy(false);
				}
			};
			/** Drop the latest stash after an explicit confirmation token. */
			const confirmDropStash = async () => {
				setBusy(true);
				setError(null);
				try {
					const action = {
						kind: "stashDrop",
						workspaceId
					};
					const confirmation = await runtime.confirm(action);
					await runtime.action(action, confirmation.token);
					setDropStashPending(false);
					onChanged();
				} catch (failure) {
					setError(asApiError(failure));
				} finally {
					setBusy(false);
				}
			};
			const sections = [
				{
					title: `冲突 (${conflicts.length})`,
					rows: conflicts,
					checked: false,
					discardable: false
				},
				{
					title: `暂存区 (${staged.length})`,
					rows: staged,
					checked: true,
					discardable: false
				},
				{
					title: `未暂存 (${unstaged.length})`,
					rows: unstaged,
					checked: false,
					discardable: true
				},
				{
					title: `未版本控制 (${untracked.length})`,
					rows: untracked,
					checked: false,
					discardable: true,
					...snapshot.untrackedCollapsed === true ? { note: "未跟踪文件过多，快照已改为折叠目录显示；逐个文件请在终端查看。" } : {}
				}
			];
			/** Render one section's rows, flat or as a nested directory tree. */
			const renderRows = (rows, checked, discardable) => {
				const nodes = [];
				const emit = (entry, depth) => {
					nodes.push(changeRow(entry, checked, busy || entry.group === "conflict", () => {
						toggle(entry);
					}, discardable ? () => requestDiscard(entry) : void 0, {
						selected: props.selectedKey === `${entry.group}:${entry.path}`,
						...props.onSelect === void 0 ? {} : { onSelect: () => {
							props.onSelect?.(entry);
						} },
						depth,
						label: changeName(entry.path)
					}));
				};
				if (props.groupByDirectory !== true) {
					for (const entry of rows) emit(entry, 0);
					return nodes;
				}
				const tree = buildChangeTree(rows);
				for (const entry of tree.files) emit(entry, 0);
				const emitDir = (raw, depth) => {
					const { node, label } = compactDir(raw);
					const open = collapsedDirs[node.path] !== true;
					nodes.push(react.createElement("button", {
						key: `dir:${node.path}`,
						className: "dgw-changeDir",
						type: "button",
						title: node.path,
						style: { paddingLeft: 14 },
						onClick: () => setCollapsedDirs((state) => ({
							...state,
							[node.path]: open
						}))
					}, ...depthGuides(depth, node.path), react.createElement("span", {
						className: "dgw-changeChevron",
						"data-open": open ? "true" : "false"
					}, react.createElement(ChevronIcon, { size: 11 })), react.createElement(FolderIcon, { size: 13 }), react.createElement("span", { className: "dgw-changeDirName" }, label), react.createElement("span", { className: "dgw-changeDirCount" }, `${countFiles(node)} 个文件`)));
					if (!open) return;
					for (const child of node.dirs.values()) emitDir(child, depth + 1);
					for (const entry of node.files) emit(entry, depth + 1);
				};
				for (const dir of tree.dirs) emitDir(dir, 0);
				return nodes;
			};
			/** Render one section header (collapsible when asked) plus its rows. */
			const renderSection = (section) => {
				const collapsible = props.collapsibleSections === true;
				const open = !collapsible || collapsedSections[section.title] !== true;
				return react.createElement("div", {
					className: "dgw-changeSection",
					key: section.title
				}, collapsible ? react.createElement("button", {
					className: "dgw-changeHead dgw-changeHead--button",
					type: "button",
					onClick: () => setCollapsedSections((state) => ({
						...state,
						[section.title]: open
					}))
				}, react.createElement("span", {
					className: "dgw-changeChevron",
					"data-open": open ? "true" : "false"
				}, react.createElement(ChevronIcon, { size: 11 })), section.title) : react.createElement("div", { className: "dgw-changeHead" }, section.title), open ? renderRows(section.rows, section.checked, section.discardable) : null, open && section.note !== void 0 ? react.createElement("div", { className: "dgw-changeNote" }, section.note) : null);
			};
			return react.createElement("div", { className: "dgw-commit" }, props.groupByDirectory === true && changeFolderPaths.length > 0 ? react.createElement("div", { className: "dgw-changeActions" }, react.createElement("button", {
				className: "dgw-linkBtn",
				type: "button",
				onClick: expandAllDirs
			}, "全部展开"), react.createElement("button", {
				className: "dgw-linkBtn",
				type: "button",
				onClick: collapseAllDirs
			}, "全部收起")) : null, react.createElement("div", { className: "dgw-changeScroll" }, clean ? react.createElement("div", { className: "dgw-empty" }, react.createElement("div", { className: "dgw-emptyBox" }, "没有要提交的内容，工作树是干净的")) : sections.filter((section) => section.rows.length > 0).map((section) => renderSection(section))), react.createElement("div", { className: "dgw-commitForm" }, react.createElement("textarea", {
				className: "dgw-textarea",
				placeholder: "提交信息",
				value: message,
				onChange: (event) => setMessage(event.target.value),
				"aria-label": "提交信息"
			}), error === null ? null : react.createElement("div", { className: "dgw-inlineError" }, describeGitError(error.code, error.message), error.detail === void 0 ? null : `\n${error.detail}`), react.createElement("div", { className: "dgw-formRow" }, react.createElement("label", { className: "dgw-label" }, react.createElement("input", {
				type: "checkbox",
				checked: amend,
				onChange: (event) => setAmend(event.target.checked)
			}), "修正上次提交"), react.createElement("button", {
				className: "dgw-btn",
				type: "button",
				disabled: busy,
				title: "把当前工作区更改放进 git stash（含未跟踪文件）",
				onClick: () => {
					run({
						kind: "stashPush",
						workspaceId,
						includeUntracked: true,
						message: "WIP from Git tool window"
					});
				}
			}, "搁置"), react.createElement("button", {
				className: "dgw-btn",
				type: "button",
				disabled: busy || snapshot.stashCount === 0,
				title: "弹出最近一次搁置",
				onClick: () => {
					run({
						kind: "stashPop",
						workspaceId
					});
				}
			}, "弹出搁置"), react.createElement("button", {
				className: "dgw-btn",
				type: "button",
				disabled: busy || snapshot.stashCount === 0,
				title: "删除最近一次搁置（不会应用内容，需确认）",
				onClick: () => setDropStashPending(true)
			}, "丢弃搁置…"), react.createElement("span", { className: "dgw-spacer" }), react.createElement("span", { className: "dgw-meta" }, `已暂存 ${staged.length}`), react.createElement("button", {
				className: "dgw-btn",
				type: "button",
				disabled: busy || message.trim() === "" || staged.length === 0 || conflicts.length > 0,
				onClick: () => {
					commit(false);
				}
			}, "提交"), react.createElement("button", {
				className: "dgw-btn dgw-btn--primary",
				type: "button",
				disabled: busy || message.trim() === "" || staged.length === 0 || conflicts.length > 0,
				onClick: () => {
					commit(true);
				}
			}, "提交并推送"))), discardRequest === null ? null : react.createElement("div", { className: "dgw-modalBackdrop" }, react.createElement("div", {
				className: "dgw-modal",
				role: "alertdialog",
				"aria-label": "确认丢弃更改"
			}, react.createElement("div", { className: "dgw-modalTitle" }, "确认丢弃更改"), react.createElement("div", { className: "dgw-modalText" }, discardRequest.untracked.length > 0 ? `将永久删除 ${discardRequest.label}，此操作不可撤销。` : `将把 ${discardRequest.label} 恢复到上次提交的内容，此操作不可撤销。`), react.createElement("div", { className: "dgw-modalActions" }, react.createElement("button", {
				className: "dgw-btn",
				type: "button",
				onClick: () => setDiscardRequest(null),
				disabled: busy
			}, "取消"), react.createElement("button", {
				className: "dgw-btn dgw-btn--danger",
				type: "button",
				onClick: () => {
					confirmDiscard();
				},
				disabled: busy
			}, discardRequest.untracked.length > 0 ? "永久删除" : "丢弃更改")))), dropStashPending ? react.createElement("div", { className: "dgw-modalBackdrop" }, react.createElement("div", {
				className: "dgw-modal",
				role: "alertdialog",
				"aria-label": "确认丢弃搁置"
			}, react.createElement("div", { className: "dgw-modalTitle" }, "确认丢弃搁置"), react.createElement("div", { className: "dgw-modalText" }, "将永久删除最近一次搁置（不会应用其中的内容），此操作不可撤销。"), react.createElement("div", { className: "dgw-modalActions" }, react.createElement("button", {
				className: "dgw-btn",
				type: "button",
				onClick: () => setDropStashPending(false),
				disabled: busy
			}, "取消"), react.createElement("button", {
				className: "dgw-btn dgw-btn--danger",
				type: "button",
				onClick: () => {
					confirmDropStash();
				},
				disabled: busy
			}, "删除搁置")))) : null);
		}
		// src/git-workspace/window/console.ts
		/**
		* Console pane: the commands the Host actually executed, newest first.
		* @module dsh-session-map/git-workspace/window/console
		*/
		/** Render the console tab. */
		function ConsolePane(props) {
			if (props.commands.length === 0) return react.createElement("div", { className: "dgw-empty" }, react.createElement("div", { className: "dgw-emptyBox" }, react.createElement("div", null, "还没有执行过 git 命令"), react.createElement("div", null, "刷新、查看日志或打开提交详情后，实际执行的命令会显示在这里。")));
			const rows = [...props.commands].reverse();
			return react.createElement("div", { className: "dgw-console" }, react.createElement("div", { className: "dgw-rows" }, ...rows.map((command, index) => react.createElement("div", {
				className: "dgw-consoleRow",
				key: `${index}-${command.argv.join(" ")}`,
				title: command.argv.join(" ")
			}, react.createElement("span", { className: command.exitCode === 0 ? "dgw-consoleExit" : "dgw-consoleExit dgw-consoleExit--fail" }, command.cancelled === true ? "cancel" : `exit ${String(command.exitCode)}`), react.createElement("span", { className: "dgw-consoleArgv" }, command.argv.join(" ")), command.truncated === true ? react.createElement("span", { className: "dgw-consoleMs" }, "truncated") : null, react.createElement("span", { className: "dgw-consoleMs" }, `${command.ms} ms`)))));
		}
		// src/git-workspace/window/css.ts
		/**
		* Stylesheet for the Git tool window.
		*
		* Every colour is a Harness theme token; the only plugin-local variables are the
		* Git semantic colours (file status and graph lanes), which the product tokens
		* do not cover. The sheet travels as a string because the static browser half
		* has no `styles` service.
		*
		* @module dsh-session-map/git-workspace/window/css
		*/
		const CSS = `
.dgw {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  --dgw-modified: #4d9fec;
  --dgw-added: #73c991;
  --dgw-deleted: #9aa0a6;
  --dgw-conflict: #f14c4c;
  --dgw-untracked: #cbcb41;
  --dgw-addBg: rgba(115, 201, 145, .14);
  --dgw-delBg: rgba(241, 76, 76, .14);
}
.dgw * { box-sizing: border-box; }
.dgw-panelIcon { display: inline-flex; align-items: center; justify-content: center; color: var(--dsw-alias-label-secondary); }
.dgw-panelIcon--active { color: var(--dsw-alias-brand-primary); }
.dgw-head {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  flex: 0 0 auto;
}
.dgw-brand { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.dgw-brand > svg { color: var(--dsw-alias-brand-primary); }
.dgw-select {
  height: 26px;
  max-width: 280px;
  padding: 0 6px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 4px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
}
.dgw-wtBadge {
  flex: 0 0 auto;
  font-size: 11px;
  line-height: 16px;
  padding: 1px 8px;
  border: 1px solid var(--dsw-alias-brand-primary);
  border-radius: 999px;
  color: var(--dsw-alias-brand-primary);
  background: transparent;
  white-space: nowrap;
}
.dgw[data-compact='true'] .dgw-wtBadge { padding: 0 6px; font-size: 10px; }
.dgw-spacer { flex: 1 1 auto; }
.dgw-iconBtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 4px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
.dgw-iconBtn:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.dgw-iconBtn:disabled { opacity: .45; cursor: default; }
.dgw-status { font-size: 11px; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.dgw-tabs {
  display: flex;
  align-items: stretch;
  gap: 2px;
  height: 32px;
  padding: 0 8px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  flex: 0 0 auto;
}
.dgw-tab {
  appearance: none;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  padding: 0 12px;
  font-size: 13px;
  cursor: pointer;
}
.dgw-tab:hover { color: var(--dsw-alias-label-primary); }
.dgw-tab--active { color: var(--dsw-alias-label-primary); border-bottom-color: var(--dsw-alias-brand-primary); }
.dgw-body { flex: 1 1 auto; min-height: 0; display: flex; }
.dgw-error {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 8px 10px 0;
  padding: 8px 10px;
  border: 1px solid var(--dsw-alias-state-error-primary);
  border-radius: 6px;
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent);
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
}
.dgw-errorText { flex: 1 1 auto; white-space: pre-wrap; word-break: break-word; }
.dgw-errorDetail {
  margin: 6px 0 0;
  max-height: 120px;
  overflow: auto;
  font-family: var(--dsw-font-mono, ui-monospace, monospace);
  font-size: 11px;
  color: var(--dsw-alias-label-secondary);
  white-space: pre-wrap;
}
.dgw-retry { border: 1px solid var(--dsw-alias-border-l2); background: transparent; color: var(--dsw-alias-label-primary); border-radius: 4px; font-size: 11px; padding: 2px 8px; cursor: pointer; }
.dgw-logLayout { position: relative; display: flex; flex: 1 1 auto; min-height: 0; min-width: 0; }
/* 窄档：分支树或提交详情占满整个日志页，头部留一个返回。 */
.dgw-drawer {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  background: var(--dsw-alias-bg-base);
}
.dgw-drawerHead {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  flex: 0 0 auto;
  padding: 0 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.dgw-backBtn { appearance: none; border: 0; background: transparent; color: var(--dsw-alias-brand-primary); font: inherit; font-size: 12px; padding: 6px 2px; cursor: pointer; }
.dgw-backBtn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; border-radius: 4px; }
.dgw-drawerTitle { color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 600; }
.dgw-drawerBody { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
.dgw-drawerBody > .dgw-tree, .dgw-drawerBody > .dgw-detail { width: 100%; flex: 1 1 auto; min-height: 0; }
/* 只能放下列表时，分支树由一个按钮打开。 */
.dgw-leadBtn {
  appearance: none;
  flex: 0 0 auto;
  height: 26px;
  padding: 0 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 4px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.dgw-leadBtn:hover { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
/* 窄档头部：品牌只留图标，工作区下拉吃掉多余宽度。 */
.dgw[data-compact='true'] .dgw-head { gap: 6px; padding: 0 8px; }
.dgw[data-compact='true'] .dgw-select { flex: 1 1 auto; min-width: 0; max-width: none; }
.dgw-tree {
  display: flex;
  flex-direction: column;
  width: 260px;
  flex: 0 0 260px;
  min-width: 200px;
  border-right: 1px solid var(--dsw-alias-border-l1);
  min-height: 0;
}
.dgw-treeHead { display: flex; align-items: center; gap: 4px; padding: 6px 8px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.dgw-search { display: flex; align-items: center; gap: 6px; flex: 1 1 auto; color: var(--dsw-alias-label-secondary); }
.dgw-searchInput {
  width: 100%;
  height: 24px;
  padding: 0 6px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 4px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
}
.dgw-treeScroll { flex: 1 1 auto; overflow: auto; padding: 4px 0 10px; }
/* Compact text actions above a tree (expand/collapse all). */
.dgw-treeActions { display: flex; justify-content: flex-end; gap: 6px; padding: 2px 8px; flex: 0 0 auto; }
.dgw-changeActions { display: flex; justify-content: flex-end; gap: 6px; padding: 4px 10px 0; flex: 0 0 auto; }
.dgw-linkBtn { border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 11px; padding: 1px 4px; border-radius: 3px; cursor: pointer; }
.dgw-linkBtn:hover { color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-bg-layer-2); }

.dgw-treeSectionHead {
  display: flex;
  align-items: center;
  gap: 4px;
  width: 100%;
  padding: 5px 8px 5px 10px;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: .02em;
  text-transform: none;
  cursor: pointer;
}
/* Groups read as blocks instead of one flat run of rows. */
.dgw-treeRow + .dgw-treeSectionHead,
.dgw-treeSectionHead + .dgw-treeSectionHead {
  margin-top: 4px;
  border-top: 1px solid var(--dsw-alias-border-l1);
}
.dgw-treeSectionHead:hover { color: var(--dsw-alias-label-primary); }
.dgw-treeSectionHead > svg { transition: transform .12s ease; }
.dgw-treeSectionHead[data-open='true'] > svg { transform: rotate(90deg); }
.dgw-treeRow {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 8px 0 20px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
}
.dgw-treeRow:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent); }
.dgw-treeRow--folder { width: 100%; border: 0; background: transparent; text-align: left; font: inherit; font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.dgw-treeRow--folder > svg:first-child { transition: transform .12s ease; }
.dgw-treeRow--folder[data-open='true'] > svg:first-child { transform: rotate(90deg); }
/* Current branch gets a light brand wash; the branch-filter selection is
   stronger and keeps its tint even while hovered. */
.dgw-treeRow--current { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 7%, transparent); }
.dgw-treeRow--active,
.dgw-treeRow--active:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent); }
.dgw-treeRow > svg { flex: 0 0 auto; color: var(--dsw-alias-label-secondary); }
.dgw-treeRow--current > svg { color: var(--dsw-alias-brand-primary); }
.dgw-treeName { overflow: hidden; text-overflow: ellipsis; }
.dgw-treeRow--current .dgw-treeName { font-weight: 600; }
.dgw-treeBadge { margin-left: auto; color: var(--dsw-alias-label-secondary); font-size: 10px; }
.dgw-list { display: flex; flex-direction: column; flex: 1 1 auto; min-width: 0; min-height: 0; border-right: 1px solid var(--dsw-alias-border-l1); }
.dgw-listHead { display: flex; align-items: center; gap: 6px; padding: 6px 8px; border-bottom: 1px solid var(--dsw-alias-border-l1); min-height: 37px; }
.dgw-chip { display: inline-flex; align-items: center; gap: 4px; height: 22px; padding: 0 8px; border-radius: 11px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent); color: var(--dsw-alias-brand-primary); font-size: 11px; white-space: nowrap; }
.dgw-rows { flex: 1 1 auto; overflow: auto; min-height: 0; }
.dgw-row {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 8px 0 0;
  background: transparent;
  cursor: default;
  white-space: nowrap;
  border-bottom: 1px solid transparent;
  /* Shift-click is a range-selection gesture in the log list. */
  user-select: none;
}
.dgw-row:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent); }
.dgw-row--active,
.dgw-row--active:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent); }
/* IDEA mutes merge commits: their subject uses the secondary text tone so a
   "Merge branch ..." entry does not compete with ordinary commits. */
.dgw-row--merge .dgw-subject { color: var(--dsw-alias-label-secondary); }
.dgw-rowMenu { flex: 0 0 auto; width: 20px; height: 20px; padding: 0; border: 0; border-radius: 3px; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 14px; line-height: 1; cursor: pointer; opacity: 0; }
.dgw-row:hover .dgw-rowMenu { opacity: 1; }
.dgw-rowMenu:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.dgw-gutter { flex: 0 0 auto; height: 26px; }
.dgw-subject { overflow: hidden; text-overflow: ellipsis; flex: 1 1 auto; }
.dgw-pills { display: inline-flex; gap: 4px; flex: 0 1 auto; overflow: hidden; }
.dgw-pill { display: inline-block; max-width: 160px; overflow: hidden; text-overflow: ellipsis; padding: 0 6px; border-radius: 8px; font-size: 10px; line-height: 16px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); }
.dgw-pill--tag { color: var(--dsw-alias-state-warn-primary); }
.dgw-meta { flex: 0 0 auto; color: var(--dsw-alias-label-secondary); font-size: 11px; }
.dgw-loadMore { width: 100%; border: 0; border-top: 1px solid var(--dsw-alias-border-l1); background: transparent; color: var(--dsw-alias-label-secondary); font-size: 12px; padding: 6px; cursor: pointer; }
.dgw-loadMore:hover { color: var(--dsw-alias-label-primary); }
.dgw-detail { display: flex; flex-direction: column; flex: 0 0 380px; width: 380px; min-width: 300px; min-height: 0; }
/* The log tab's outer columns own the adjustable width; the panes fill them. */
.dgw-treeCol { display: flex; flex-direction: column; flex: 0 0 auto; min-height: 0; min-width: 0; }
.dgw-treeCol > .dgw-tree { width: 100%; flex: 1 1 auto; min-width: 0; }
.dgw-detailCol { display: flex; flex-direction: column; flex: 0 0 auto; min-height: 0; min-width: 0; }
.dgw-detailCol > .dgw-detail { width: 100%; flex: 1 1 auto; min-width: 0; }
.dgw-splitter { flex: 0 0 5px; width: 5px; cursor: col-resize; background: transparent; }
.dgw-splitter:hover, .dgw-splitter:active { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 30%, transparent); }
.dgw-detailHead { display: flex; align-items: center; gap: 6px; padding: 6px 8px; border-bottom: 1px solid var(--dsw-alias-border-l1); min-height: 37px; }
.dgw-hash { font-family: var(--dsw-font-mono, ui-monospace, monospace); font-size: 12px; color: var(--dsw-alias-label-primary); }
.dgw-detailScroll { flex: 0 0 auto; max-height: 45%; overflow: auto; padding: 8px 10px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.dgw-msg { white-space: pre-wrap; word-break: break-word; margin-bottom: 8px; }
.dgw-detailMeta { font-size: 11px; color: var(--dsw-alias-label-secondary); display: flex; flex-direction: column; gap: 3px; }
.dgw-detailRefs { display: flex; flex-wrap: wrap; gap: 4px; margin: 6px 0; }
.dgw-sectionTitle { font-size: 11px; font-weight: 600; color: var(--dsw-alias-label-secondary); margin: 8px 0 4px; }
.dgw-fileRow { display: flex; align-items: center; gap: 6px; height: 24px; padding: 0 4px; border-radius: 3px; cursor: pointer; white-space: nowrap; }
.dgw-fileRow:hover { background: var(--dsw-alias-bg-layer-2); }
.dgw-fileRow--active,
.dgw-fileRow--active:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent); }
.dgw-fileRow > svg { flex: 0 0 auto; color: var(--dsw-alias-label-secondary); }
.dgw-filePath { overflow: hidden; text-overflow: ellipsis; flex: 1 1 auto; font-family: var(--dsw-font-mono, ui-monospace, monospace); font-size: 11px; }
.dgw-fileStat { flex: 0 0 auto; font-size: 10px; color: var(--dsw-alias-label-secondary); }
.dgw-fileStat--add { color: var(--dgw-added); }
.dgw-fileStat--del { color: var(--dgw-conflict); }
.dgw-diff { flex: 1 1 auto; min-height: 0; overflow: auto; font-family: var(--dsw-font-mono, ui-monospace, monospace); font-size: 11px; line-height: 17px; }
.dgw-diffLine { display: flex; white-space: pre; padding-right: 8px; }
.dgw-diffLine--add { background: var(--dgw-addBg); }
.dgw-diffLine--del { background: var(--dgw-delBg); }
.dgw-diffLineNo { flex: 0 0 42px; color: var(--dsw-alias-label-secondary); text-align: right; padding-right: 8px; user-select: none; }
.dgw-diffSign { flex: 0 0 14px; color: var(--dsw-alias-label-secondary); }
.dgw-hunkHead { color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-bg-layer-1); padding: 2px 8px; }
.dgw-empty { display: flex; align-items: center; justify-content: center; flex: 1 1 auto; padding: 24px; color: var(--dsw-alias-label-secondary); font-size: 12px; text-align: center; }
.dgw-emptyBox { display: flex; flex-direction: column; align-items: center; gap: 6px; max-width: 320px; }
.dgw-loading { display: flex; align-items: center; justify-content: center; flex: 1 1 auto; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.dgw-console { display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; }
.dgw-consoleRow { display: flex; gap: 8px; padding: 5px 10px; border-bottom: 1px solid var(--dsw-alias-border-l1); font-family: var(--dsw-font-mono, ui-monospace, monospace); font-size: 11px; }
.dgw-consoleExit { flex: 0 0 auto; color: var(--dsw-alias-state-success-primary); }
.dgw-consoleExit--fail { color: var(--dsw-alias-state-error-primary); }
.dgw-consoleArgv { flex: 1 1 auto; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dgw-consoleMs { flex: 0 0 auto; color: var(--dsw-alias-label-secondary); }
.dgw-statusBar { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 12px; min-height: 24px; padding: 3px 10px; border-top: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); font-size: 11px; flex: 0 0 auto; }
.dgw-statusBar--warn { color: var(--dsw-alias-state-warn-primary); }
.dgw-commit { position: relative; display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; }
.dgw-changeScroll { flex: 1 1 auto; overflow: auto; min-height: 0; padding: 4px 0; }
.dgw-changeSection { padding: 2px 0; }
.dgw-changeHead { display: flex; align-items: center; gap: 6px; padding: 3px 10px; color: var(--dsw-alias-label-secondary); font-size: 11px; font-weight: 600; }
.dgw-changeRow { display: flex; align-items: center; gap: 6px; height: 24px; padding: 0 10px 0 8px; cursor: pointer; }
.dgw-changeRow:hover { background: var(--dsw-alias-bg-layer-2); }
/* The right-column page previews on row click: the matching row stays marked. */
.dgw-changeRow--active,
.dgw-changeRow--active:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent); }
/* One vertical guide per nesting level, so deep paths read as a tree. */
.dgw-changeGuide,
.dgw-treeGuide {
  flex: 0 0 12px;
  width: 12px;
  align-self: stretch;
  border-left: 1px solid var(--dsw-alias-border-l2);
}
.dgw-changeHead--button { width: 100%; border: 0; background: transparent; text-align: left; cursor: pointer; }
.dgw-checkbox { flex: 0 0 14px; width: 14px; height: 14px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 3px; background: var(--dsw-alias-bg-layer-1); display: inline-flex; align-items: center; justify-content: center; font-size: 10px; line-height: 1; color: var(--dsw-alias-bg-base); }
.dgw-checkbox--button { padding: 0; font: inherit; cursor: pointer; }
.dgw-checkbox[data-checked='true'] { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); }
/* Directory rows of the grouped change tree (right-column page). */
.dgw-changeDir { display: flex; align-items: center; gap: 5px; width: 100%; height: 24px; padding: 0 10px 0 8px; border: 0; background: transparent; color: var(--dsw-alias-label-primary); font-size: 12px; text-align: left; cursor: pointer; white-space: nowrap; }
.dgw-changeDir:hover { background: var(--dsw-alias-bg-layer-2); }
.dgw-changeDirName { flex: 0 1 auto; min-width: 0; font-weight: 600; overflow: hidden; text-overflow: ellipsis; }
.dgw-changeDirCount { margin-left: auto; color: var(--dsw-alias-label-secondary); font-size: 10px; }
.dgw-changeChevron { display: inline-flex; transition: transform .12s ease; }
.dgw-changeChevron[data-open='true'] { transform: rotate(90deg); }
/* Shown when a huge untracked tree made the Host fall back to collapsed dirs. */
.dgw-changeNote { padding: 2px 10px 4px 28px; color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1.5; }
.dgw-changePath { flex: 1 1 auto; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--dsw-font-mono, ui-monospace, monospace); font-size: 11px; }
.dgw-changeStatus { flex: 0 0 auto; font-size: 10px; font-weight: 700; }
.dgw-discard { flex: 0 0 auto; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 10px; cursor: pointer; opacity: 0; }
.dgw-changeRow:hover .dgw-discard { opacity: 1; }
.dgw-discard:hover { color: var(--dsw-alias-state-error-primary); }
.dgw-commitForm { flex: 0 0 auto; border-top: 1px solid var(--dsw-alias-border-l1); padding: 8px 10px; display: flex; flex-direction: column; gap: 6px; }
.dgw-textarea { min-height: 64px; max-height: 180px; resize: vertical; padding: 6px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 4px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; }
.dgw-formRow { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.dgw-label { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.dgw-btn { height: 26px; padding: 0 10px; flex: 0 0 auto; white-space: nowrap; border: 1px solid var(--dsw-alias-border-l2); border-radius: 4px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 12px; cursor: pointer; }
.dgw-btn:hover { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
.dgw-btn:disabled { opacity: .5; cursor: default; }
.dgw-btn--primary { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); }
.dgw-btn--danger { background: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-bg-base); }
.dgw-inlineError { color: var(--dsw-alias-state-error-primary); font-size: 11px; white-space: pre-wrap; }
.dgw-modalBackdrop { position: absolute; inset: 0; background: rgba(0,0,0,.45); display: flex; align-items: center; justify-content: center; z-index: 10; }
.dgw-modal { width: 360px; max-width: calc(100% - 32px); border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-overlay); padding: 14px; display: flex; flex-direction: column; gap: 10px; box-shadow: 0 8px 24px rgba(0,0,0,.35); }
.dgw-modalTitle { font-weight: 600; }
.dgw-modalText { font-size: 12px; color: var(--dsw-alias-label-secondary); white-space: pre-wrap; word-break: break-word; }
/* Push preview: IDEA-style two panes, commits on the left, changed files on the right. */
.dgw-pushModal {
  width: min(900px, calc(100vw - 80px));
  height: min(620px, calc(100vh - 120px));
  max-width: none;
  padding: 0;
  gap: 0;
  overflow: hidden;
  background: var(--dsw-alias-bg-overlay);
  color: var(--dsw-alias-label-primary);
}
.dgw-pushTitle {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px 10px 16px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  font-size: 13px;
  font-weight: 600;
}
.dgw-pushTitleText { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dgw-pushClose { flex: 0 0 auto; }
.dgw-pushBody { display: flex; flex: 1 1 auto; min-height: 0; }
/* 窄档：对话框占满整屏，三块竖着排，拖动分隔条不出现。 */
.dgw-pushModal--stacked {
  width: 100vw;
  max-width: none;
  height: 100vh;
  height: 100dvh;
  border-radius: 0;
}
.dgw-pushBody--stacked { flex-direction: column; overflow-y: auto; }
.dgw-pushLeft--stacked {
  flex: 0 0 auto;
  width: 100%;
  max-height: 40vh;
  max-height: 40dvh;
  overflow: auto;
  border-right: 0;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.dgw-pushFilesSection { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
.dgw-pushBody--stacked .dgw-pushFilesSection { flex: 0 0 auto; min-height: 0; }
.dgw-pushBody--stacked .dgw-pushFiles { max-height: 34vh; max-height: 34dvh; }
.dgw-pushMessage--stacked { max-height: 30vh; max-height: 30dvh; }
.dgw-pushHint { padding: 6px 10px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.4; }
.dgw-pushModal--stacked .dgw-pushFooter { flex-wrap: wrap; }
.dgw-pushModal--stacked .dgw-choice { flex-basis: 100%; }
.dgw-pushModal--stacked .dgw-btn { flex: 1 1 auto; }
.dgw-pushLeft {
  flex: 0 0 280px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-right: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-base);
  /* Shift-click extends the row selection; without this the browser would also
     drag-select the commit text. */
  user-select: none;
}
/* The branch row stays pinned; only the commit list scrolls. */
.dgw-pushMapping { flex: 0 0 auto; display: flex; align-items: center; gap: 6px; }
.dgw-pushBranchToggle { flex: 0 0 auto; display: inline-flex; padding: 0; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; }
.dgw-pushBranchToggle svg { transition: transform .12s ease; }
.dgw-pushBranchToggle[data-open='true'] svg { transform: rotate(90deg); }
.dgw-pushMappingText { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dgw-pushCommits {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  display: flex;
  flex-direction: column;
  margin-left: 18px;
  border-left: 1px solid var(--dsw-alias-border-l1);
  background: transparent;
}
.dgw-pushMapping {
  flex: 0 0 auto;
  padding: 10px 12px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
/* Three explicit states: transparent, a light hover wash, and a pale blue
   selection that keeps its tint while hovered. */
.dgw-pushMapping:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent); }
.dgw-pushMapping--active,
.dgw-pushMapping--active:hover { background: color-mix(in srgb, #4f9cf9 20%, transparent); color: var(--dsw-alias-label-primary); }
.dgw-pushMapping--active .dgw-meta { color: var(--dsw-alias-label-secondary); opacity: 1; }
.dgw-pushCommit {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 12px 8px 10px;
  border-bottom: 0;
  background: transparent;
  font-size: 12px;
  cursor: pointer;
}
.dgw-pushCommit:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent); }
.dgw-pushCommit--active,
.dgw-pushCommit--active:hover { background: color-mix(in srgb, #4f9cf9 20%, transparent); color: var(--dsw-alias-label-primary); }
.dgw-pushCommit--active .dgw-meta { color: var(--dsw-alias-label-secondary); opacity: 1; }
.dgw-pushRight { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; background: var(--dsw-alias-bg-base); }
/* Two draggable edges: left/right widths, then file/message heights. */
.dgw-pushVSplit {
  flex: 0 0 6px;
  width: 6px;
  cursor: col-resize;
  background: var(--dsw-alias-bg-layer-1);
  border-left: 1px solid var(--dsw-alias-border-l1);
  border-right: 1px solid var(--dsw-alias-border-l1);
}
.dgw-pushHSplit {
  flex: 0 0 6px;
  height: 6px;
  cursor: row-resize;
  background: var(--dsw-alias-bg-layer-1);
  border-top: 1px solid var(--dsw-alias-border-l1);
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.dgw-pushVSplit:hover, .dgw-pushHSplit:hover { background: color-mix(in srgb, #4f9cf9 30%, transparent); }
.dgw-pushSectionHead {
  flex: 0 0 auto;
  padding: 8px 12px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  background: transparent;
  font-size: 11px;
  font-weight: 600;
  color: var(--dsw-alias-label-secondary);
}
.dgw-pushFiles { flex: 1 1 auto; overflow: auto; padding: 8px 10px; display: flex; flex-direction: column; gap: 1px; }
/* Bottom half of the right pane: the selected commit's full message. */
.dgw-pushMessage {
  flex: 0 0 auto;
  max-height: none;
  overflow: auto;
  padding: 10px 14px;
  box-sizing: border-box;
  border-top: 0;
  background: var(--dsw-alias-bg-base);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dgw-pushMessage .dgw-pushSectionHead { flex: 0 0 auto; padding: 0 0 4px; border-bottom: 0; background: transparent; }
.dgw-pushMessageHead { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.dgw-pushMessageBody { white-space: pre-wrap; word-break: break-word; font-size: 12px; color: var(--dsw-alias-label-primary); }
.dgw-pushMessageMeta { font-size: 11px; color: var(--dsw-alias-label-secondary); }
.dgw-pushFolder, .dgw-pushFile { display: flex; align-items: center; gap: 8px; font-size: 12px; height: 22px; padding-right: 4px; }
.dgw-pushFolder { color: var(--dsw-alias-label-primary); font-weight: 600; }
.dgw-pushFolder > svg, .dgw-pushFile > svg { flex: 0 0 auto; color: var(--dsw-alias-label-secondary); }
.dgw-pushFolderName { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dgw-pushFolder > .dgw-meta { margin-left: auto; }
.dgw-pushFile:hover { background: var(--dsw-alias-bg-layer-1); border-radius: 3px; }
.dgw-pushSubject, .dgw-pushFilePath { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dgw-pushFilePath { font-family: var(--dsw-font-mono, ui-monospace, monospace); font-size: 11px; }
.dgw-pushFileStatus { flex: 0 0 14px; color: var(--dsw-alias-label-secondary); }
.dgw-pushEmpty { padding: 12px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.dgw-pushFooter {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: var(--dsw-alias-bg-layer-1);
  border-top: 1px solid var(--dsw-alias-border-l1);
}
.dgw-choice { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--dsw-alias-label-primary); cursor: pointer; }
.dgw-choice input { accent-color: var(--dsw-alias-brand-primary); }
.dgw-modalActions { display: flex; justify-content: flex-end; gap: 8px; }
.dgw-menu { position: fixed; z-index: 20; min-width: 170px; padding: 4px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 6px; background: var(--dsw-alias-bg-overlay); box-shadow: 0 8px 24px rgba(0,0,0,.35); display: flex; flex-direction: column; }
.dgw-menuItem { border: 0; background: transparent; text-align: left; padding: 5px 10px; border-radius: 4px; color: var(--dsw-alias-label-primary); font-size: 12px; cursor: pointer; }
.dgw-menuItem:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-brand-primary); }
.dgw-fieldLabel { font-size: 11px; color: var(--dsw-alias-label-secondary); }
.dgw-input { height: 26px; padding: 0 6px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 4px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 12px; }
/* Side-by-side diff: two code panes that scroll horizontally (linked), and a
   fixed centre gutter with both line numbers. Vertical scrolling is mirrored
   across all three so rows stay aligned; the numbers never move sideways. */
.dgw-diffSide { display: flex; align-items: stretch; height: 100%; min-height: 0; overflow: hidden; }
.dgw-diffSidePane { flex: 1 1 50%; min-width: 0; min-height: 0; overflow-x: scroll; overflow-y: auto; overscroll-behavior: contain; }
/* Both panes keep their own (linked) vertical scrollbar, like IDEA's diff:
   dragging either one moves both, and wheel/trackpad still works. */
.dgw-diffSideGutter {
  flex: 0 0 84px;
  width: 84px;
  min-height: 0;
  overflow: hidden;
  border-left: 1px solid var(--dsw-alias-border-l1);
  border-right: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-base);
}
.dgw-diffGutterTrack { display: flex; flex-direction: column; width: 100%; will-change: transform; }
.dgw-diffSideRow {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  width: max-content;
  min-width: 100%;
  height: 17px;
  line-height: 17px;
  white-space: pre;
  padding: 0 8px;
}
.dgw-diffSideRow--add { background: var(--dgw-addBg); }
.dgw-diffSideRow--del { background: var(--dgw-delBg); }
.dgw-diffSideText { flex: 0 0 auto; }
.dgw-diffSideHunk {
  flex: 0 0 auto;
  width: max-content;
  min-width: 100%;
  height: 20px;
  line-height: 20px;
  padding: 0 8px;
  color: var(--dsw-alias-brand-primary);
  background: var(--dsw-alias-bg-layer-1);
}
.dgw-diffSideHunk--blank { color: transparent; }
.dgw-diffGutterRow { display: flex; flex: 0 0 auto; height: 17px; }
.dgw-diffGutterNo {
  flex: 1 1 50%;
  min-width: 0;
  padding-right: 6px;
  text-align: right;
  font-size: 11px;
  line-height: 17px;
  color: var(--dsw-alias-label-secondary);
  user-select: none;
}
.dgw-diffGutterNo--add { background: var(--dgw-addBg); }
.dgw-diffGutterNo--del { background: var(--dgw-delBg); }
.dgw-diffGutterHunk { flex: 0 0 auto; height: 20px; background: var(--dsw-alias-bg-layer-1); }

/* 触屏：行高与命中尺寸抬一档，只在悬停时出现的操作改成常显，分隔条交给布局决定宽窄。文本输入抬到 16px，避免 iOS 聚焦时放大整页。 */
@media (hover: none), (pointer: coarse) {
  .dgw-iconBtn { width: 32px; height: 32px; }
  .dgw-tab { min-height: 40px; }
  .dgw-treeRow { min-height: 32px; }
  .dgw-row { height: 36px; }
  .dgw-rowMenu { opacity: 1; width: 28px; height: 28px; }
  .dgw-changeRow { height: 32px; }
  .dgw-changeDir { height: 32px; }
  .dgw-discard { opacity: 1; padding: 8px 4px; font-size: 11px; }
  .dgw-splitter { display: none; }
  .dgw-btn, .dgw-leadBtn, .dgw-retry { min-height: 34px; }
  .dgw-select { height: 32px; }
  .dgw-searchInput { height: 32px; font-size: 16px; }
  .dgw-input, .dgw-select, .dgw-textarea { font-size: 16px; }
  .dgw-loadMore { min-height: 40px; }
  .dgw-pushVSplit, .dgw-pushHSplit, .dgw-rb__vsplit, .dgw-rb__detailsSplit { display: none; }
}
`;
		// src/git-workspace/window/log-layout.ts
		/**
		* Git 工具窗口的分档。
		*
		* 日志页是三栏（分支树 / 提交列表 / 提交详情）。面板窄下去时先让详情变成覆盖式抽屉，再让分支树也变成抽屉，列表始终占满宽度；工具窗口的头部在更窄时只留图标与工作区下拉。
		*
		* @module dsh-session-map/git-workspace/window/log-layout
		*/
		/**
		* 按面板宽度选日志页排法。
		* @param width - 面板根节点的宽度，单位像素。
		* @returns `three` 三栏并排，`two` 详情走抽屉，`one` 分支树与详情都走抽屉。
		*/
		function logPaneMode(width) {
			if (width >= 730) return "three";
			if (width >= 465) return "two";
			return "one";
		}
		/**
		* 按面板宽度选头部排法。
		* @param width - 面板根节点的宽度，单位像素。
		* @returns `compact` 时隐藏品牌文字与状态摘要，只留下拉与图标按钮。
		*/
		function gitHeaderMode(width) {
			return width < 560 ? "compact" : "full";
		}
		// src/git-workspace/window/feedback.ts
		/**
		* Shared feedback panes for the two Git carriers: the inline error banner and
		* the "not a repository" empty state. Both were private to the main panel's
		* shell; the right-column page shows the same words, so they live here.
		*
		* @module dsh-session-map/git-workspace/window/feedback
		*/
		/** Render one inline error banner. */
		function ErrorBanner(props) {
			if (props.error === null) return null;
			return react.createElement("div", {
				className: "dgw-error",
				role: "alert"
			}, react.createElement("div", { className: "dgw-errorText" }, describeGitError(props.error.code, props.error.message), props.error.detail === void 0 ? null : react.createElement("pre", { className: "dgw-errorDetail" }, props.error.detail)), react.createElement("button", {
				className: "dgw-retry",
				type: "button",
				onClick: props.onRetry
			}, "重试"));
		}
		/** Render the empty state for a workspace that has no git repository. */
		function NoRepo(props) {
			return react.createElement("div", { className: "dgw-empty" }, react.createElement("div", { className: "dgw-emptyBox" }, react.createElement("div", null, "当前工作区不是 git 仓库"), react.createElement("div", null, "请在工作中选择另一个目录，或先在此目录初始化 git。"), react.createElement("button", {
				className: "dgw-retry",
				type: "button",
				onClick: props.onRetry
			}, "重新检测")));
		}
		// src/git-workspace/window/worktree-badge.ts
		/**
		* Shared "linked worktree" badge for the Git tool window and the right-column
		* Git page.
		*
		* @module dsh-session-map/git-workspace/window/worktree-badge
		*/
		/**
		* Render the linked-worktree badge.
		* @param props - repository root and CSS class.
		* @returns the badge element.
		*/
		function WorktreeBadge({ root, className }) {
			return react.createElement("span", {
				className: className ?? "dgw-wtBadge",
				title: `当前是链接工作树（git worktree）：${root}`
			}, "工作树");
		}
		// src/git-workspace/window/shell.ts
		/**
		* The Git tool window shell: workspace picker, tabs, polling, selection and the
		* three panes. It is a `main` panel component, so it receives the framework's
		* `useWorkspaces` / `useSessions` hooks as props and has no session of its own.
		*
		* The shell is a factory over a {@link GitWindowApi} so the SSR smoke test can
		* render it with fixtures instead of the network.
		*
		* @module dsh-session-map/git-workspace/window/shell
		*/
		/** Browser-local key remembering the panel is open across reloads. */
		const PANEL_OPEN_KEY = "dsh.git-window.panelOpen";
		/** Browser-local key remembering the last workspace. */
		const WORKSPACE_KEY = "dsh.git-window.workspaceId";
		/** Browser-local key remembering the active tab. */
		const TAB_KEY = "dsh.git-window.tab";
		/** Read one browser-local string. */
		function readStored(key) {
			if (typeof localStorage === "undefined") return null;
			try {
				return localStorage.getItem(key);
			} catch {
				return null;
			}
		}
		/** Write one browser-local string; denial is not an error. */
		function writeStored(key, value) {
			if (typeof localStorage === "undefined") return;
			try {
				localStorage.setItem(key, value);
			} catch {}
		}
		/** Normalize one unknown failure into the API error shape. */
		function toApiError$1(error) {
			if (error instanceof GitApiError) return error;
			return new GitApiError("internal", error instanceof Error ? error.message : String(error));
		}
		/** Stable selector for the Workspace rows. */
		function selectItems(state) {
			return state.items;
		}
		/** Stable selector for the current Session id. */
		function selectCurrent(state) {
			return state.current;
		}
		/** Browser-local key for the log tab's column widths. */
		const LOG_COLUMNS_KEY = "dsh.git-window.logColumns";
		/** Width bounds for the branch tree and the commit-detail column. */
		const TREE_WIDTH_MIN = 180;
		const TREE_WIDTH_MAX = 420;
		const DETAIL_WIDTH_MIN = 260;
		const DETAIL_WIDTH_MAX = 640;
		/** Clamp one column width into its allowed range. */
		function clampWidth(value, min, max) {
			return Math.min(Math.max(min, Math.round(value)), max);
		}
		/** Read the saved column widths, falling back to the historical defaults. */
		function readLogColumns() {
			const fallback = {
				tree: 260,
				detail: 380
			};
			const raw = readStored(LOG_COLUMNS_KEY);
			if (raw === null) return fallback;
			try {
				const parsed = JSON.parse(raw);
				return {
					tree: typeof parsed.tree === "number" ? clampWidth(parsed.tree, TREE_WIDTH_MIN, TREE_WIDTH_MAX) : fallback.tree,
					detail: typeof parsed.detail === "number" ? clampWidth(parsed.detail, DETAIL_WIDTH_MIN, DETAIL_WIDTH_MAX) : fallback.detail
				};
			} catch {
				return fallback;
			}
		}
		/** Poll interval while the tab is visible and focused. */
		const POLL_VISIBLE_MS$1 = 3e3;
		/** Poll interval after the panel has been hidden for a while. */
		const POLL_HIDDEN_MS$1 = 1e4;
		/** Build the panel component over one runtime. */
		function createGitPanel(runtime) {
			return function GitPanel(props) {
				const useWorkspaces = props.useWorkspaces;
				const useSessions = props.useSessions;
				const items = typeof useWorkspaces === "function" ? useWorkspaces(selectItems) : [];
				const current = typeof useSessions === "function" ? useSessions(selectCurrent) : void 0;
				const [choice, setChoice] = react.useState(() => readStored(WORKSPACE_KEY));
				const [tab, setTab] = react.useState(() => {
					const stored = readStored(TAB_KEY);
					return stored === "console" || stored === "commit" ? stored : "log";
				});
				const [refreshKey, setRefreshKey] = react.useState(0);
				const [snapshot, setSnapshot] = react.useState(null);
				const [snapshotError, setSnapshotError] = react.useState(null);
				const [snapshotLoading, setSnapshotLoading] = react.useState(false);
				const [branchFilter, setBranchFilter] = react.useState(null);
				const [queryInput, setQueryInput] = react.useState("");
				const [query, setQuery] = react.useState("");
				const [log, setLog] = react.useState({
					commits: [],
					hasMore: false
				});
				const [logLoading, setLogLoading] = react.useState(false);
				const [logLoadingMore, setLogLoadingMore] = react.useState(false);
				const [logError, setLogError] = react.useState(null);
				const [selectedHash, setSelectedHash] = react.useState(null);
				const [selectedOids, setSelectedOids] = react.useState([]);
				const [mergedFiles, setMergedFiles] = react.useState(null);
				const [multiDetails, setMultiDetails] = react.useState(null);
				const [diffRange, setDiffRange] = react.useState(null);
				const pendingFileRef = react.useRef(null);
				const [detail, setDetail] = react.useState(null);
				const [detailLoading, setDetailLoading] = react.useState(false);
				const [detailError, setDetailError] = react.useState(null);
				const [selectedFile, setSelectedFile] = react.useState(null);
				const [diff, setDiff] = react.useState(null);
				const [diffLoading, setDiffLoading] = react.useState(false);
				const [diffError, setDiffError] = react.useState(null);
				const [commands, setCommands] = react.useState([]);
				const [actionError, setActionError] = react.useState(null);
				const [branchPrompt, setBranchPrompt] = react.useState(null);
				const [branchValue, setBranchValue] = react.useState("");
				const [branchForce, setBranchForce] = react.useState(false);
				const [branchBusy, setBranchBusy] = react.useState(false);
				const [branchError, setBranchError] = react.useState(null);
				const [job, setJob] = react.useState(null);
				const [jobBusy, setJobBusy] = react.useState(false);
				const [resetTarget, setResetTarget] = react.useState(null);
				const [resetMode, setResetMode] = react.useState("mixed");
				const [resetBusy, setResetBusy] = react.useState(false);
				const [resetError, setResetError] = react.useState(null);
				const [tagTarget, setTagTarget] = react.useState(null);
				const [tagName, setTagName] = react.useState("");
				const [tagBusy, setTagBusy] = react.useState(false);
				const [tagError, setTagError] = react.useState(null);
				const [tagDeleteTarget, setTagDeleteTarget] = react.useState(null);
				const [tagDeleteBusy, setTagDeleteBusy] = react.useState(false);
				const [tagDeleteError, setTagDeleteError] = react.useState(null);
				const [forcePushTarget, setForcePushTarget] = react.useState(null);
				const [forcePushBusy, setForcePushBusy] = react.useState(false);
				const [forcePushError, setForcePushError] = react.useState(null);
				const [updateDialog, setUpdateDialog] = react.useState(null);
				const [pushOpen, setPushOpen] = react.useState(false);
				const [pushPreview, setPushPreview] = react.useState(null);
				const [pushPreviewLoading, setPushPreviewLoading] = react.useState(false);
				const [pushPreviewError, setPushPreviewError] = react.useState(null);
				const [pushForce, setPushForce] = react.useState(false);
				const [logColumns, setLogColumns] = react.useState(() => readLogColumns());
				const logColumnsRef = react.useRef(logColumns);
				logColumnsRef.current = logColumns;
				const measured = useElementWidth(props.width);
				const paneMode = logPaneMode(measured.width);
				const compactHeader = gitHeaderMode(measured.width) === "compact";
				const [overlay, setOverlay] = react.useState(null);
				const columnDrag = react.useRef(null);
				react.useEffect(() => {
					const move = (event) => {
						const drag = columnDrag.current;
						if (drag === null) return;
						const delta = event.clientX - drag.startX;
						setLogColumns((previous) => drag.kind === "tree" ? {
							...previous,
							tree: clampWidth(drag.base + delta, TREE_WIDTH_MIN, TREE_WIDTH_MAX)
						} : {
							...previous,
							detail: clampWidth(drag.base - delta, DETAIL_WIDTH_MIN, DETAIL_WIDTH_MAX)
						});
					};
					const up = () => {
						if (columnDrag.current === null) return;
						columnDrag.current = null;
						document.body.style.userSelect = "";
						writeStored(LOG_COLUMNS_KEY, JSON.stringify(logColumnsRef.current));
					};
					window.addEventListener("pointermove", move);
					window.addEventListener("pointerup", up);
					return () => {
						window.removeEventListener("pointermove", move);
						window.removeEventListener("pointerup", up);
						document.body.style.userSelect = "";
					};
				}, []);
				const startColumnDrag = (kind, event) => {
					event.preventDefault();
					document.body.style.userSelect = "none";
					columnDrag.current = {
						kind,
						startX: event.clientX,
						base: kind === "tree" ? logColumns.tree : logColumns.detail
					};
				};
				const remembered = readStored(WORKSPACE_KEY);
				const workspaceId = (items.find((item) => item.workspaceId === choice) ?? items.find((item) => item.workspaceId === remembered) ?? items.find((item) => current !== void 0 && item.sessionIds.includes(current)) ?? items[0])?.workspaceId ?? null;
				const upstreamRef = snapshot?.head.upstream?.ref ?? null;
				const upstreamOid = upstreamRef === null ? null : snapshot?.branches.find((branch) => branch.type === "remote" && (branch.ref === upstreamRef || branch.name === upstreamRef || upstreamRef.endsWith("/" + branch.name)))?.oid ?? null;
				react.useEffect(() => {
					if (workspaceId === null || selectedOids.length <= 1) {
						setMergedFiles(null);
						setMultiDetails(null);
						return;
					}
					let cancelled = false;
					Promise.all(selectedOids.map(async (oid) => {
						try {
							return {
								oid,
								detail: (await runtime.commit(workspaceId, oid)).commit
							};
						} catch {
							return {
								oid,
								detail: null
							};
						}
					})).then((entries) => {
						if (cancelled) return;
						const map = /* @__PURE__ */ new Map();
						for (const entry of entries) if (entry.detail !== null) map.set(entry.oid, entry.detail);
						setMultiDetails(map);
						setMergedFiles(mergeCommitFiles([...map.values()].map((detail) => detail.files)));
					});
					return () => {
						cancelled = true;
					};
				}, [selectedOids, workspaceId]);
				react.useEffect(() => {
					setDiffRange(null);
				}, [selectedOids]);
				/** Pick the selected commit that contains a merged-view file, then load its diff. */
				const selectMergedFile = (path) => {
					const candidates = log.commits.filter((row) => selectedOids.includes(row.oid) && multiDetails?.get(row.oid)?.files.some((file) => file.path === path) === true);
					if (candidates.length === 0) return;
					const latest = candidates[0];
					const earliest = candidates[candidates.length - 1];
					const firstParent = (multiDetails?.get(earliest.oid)?.parents ?? [])[0] ?? "4b825dc642cb6eb9a060e54bf8d69288fbee4904";
					setSelectedFile(path);
					setDiffRange({
						from: firstParent,
						to: latest.oid,
						file: path
					});
				};
				const appendCommands = react.useCallback((incoming) => {
					if (incoming.length === 0) return;
					setCommands((previous) => [...previous, ...incoming].slice(-300));
				}, []);
				react.useEffect(() => {
					if (workspaceId === null || diffRange === null) return void 0;
					let stopped = false;
					const controller = new AbortController();
					setDiffLoading(true);
					runtime.diff({
						workspaceId,
						hash: diffRange.to,
						from: diffRange.from,
						file: diffRange.file,
						context: 3
					}, controller.signal).then((result) => {
						if (stopped) return;
						setDiff(parseUnifiedDiff(result.patch, diffRange.file, result.truncated));
						setDiffError(null);
						appendCommands(result.commands);
					}).catch((error) => {
						if (stopped || isAbortError$2(error)) return;
						setDiffError(toApiError$1(error));
					}).finally(() => {
						if (!stopped) setDiffLoading(false);
					});
					return () => {
						stopped = true;
						controller.abort();
					};
				}, [
					workspaceId,
					diffRange,
					appendCommands
				]);
				const retry = react.useCallback(() => {
					setSnapshotError(null);
					setLogError(null);
					setDetailError(null);
					setDiffError(null);
					setActionError(null);
					setBranchError(null);
					setRefreshKey((key) => key + 1);
				}, []);
				/** Check out one local branch and refresh both history views. */
				const checkoutBranch = async (ref) => {
					if (workspaceId === null || branchBusy) return;
					setBranchBusy(true);
					setActionError(null);
					try {
						await runtime.action({
							kind: "checkout",
							workspaceId,
							ref
						});
						setBranchFilter(null);
						setSelectedHash(null);
						setRefreshKey((key) => key + 1);
					} catch (error) {
						setActionError(toApiError$1(error));
					} finally {
						setBranchBusy(false);
					}
				};
				const openBranchDialog = (prompt, initial) => {
					setBranchPrompt(prompt);
					setBranchValue(initial);
					setBranchForce(false);
					setBranchError(null);
				};
				/** Run the dialog's create/rename/delete round-trip. */
				const submitBranchDialog = async () => {
					if (workspaceId === null || branchPrompt === null || branchBusy) return;
					const name = branchValue.trim();
					if (branchPrompt.kind !== "delete" && name === "") return;
					setBranchBusy(true);
					setBranchError(null);
					try {
						if (branchPrompt.kind === "create") await runtime.action({
							kind: "createBranch",
							workspaceId,
							name,
							...branchPrompt.start === void 0 ? {} : { start: branchPrompt.start }
						});
						else if (branchPrompt.kind === "rename") await runtime.action({
							kind: "renameBranch",
							workspaceId,
							from: branchPrompt.branch ?? "",
							to: name
						});
						else {
							const action = {
								kind: "deleteBranch",
								workspaceId,
								name: branchPrompt.branch ?? "",
								force: branchForce
							};
							const confirmation = await runtime.confirm(action);
							await runtime.action(action, confirmation.token);
						}
						setBranchPrompt(null);
						setBranchFilter(null);
						setSelectedHash(null);
						setRefreshKey((key) => key + 1);
					} catch (error) {
						setBranchError(toApiError$1(error));
					} finally {
						setBranchBusy(false);
					}
				};
				/** Chinese label for one job kind. */
				const jobLabel = (kind) => {
					switch (kind) {
						case "fetch": return "下载远端状态";
						case "update": return "更新当前分支";
						case "push": return "推送";
						default: return kind;
					}
				};
				/** Follow one job through SSE, falling back to polling when the stream fails. */
				const watchJob = (id) => {
					let stopped = false;
					let source;
					const finish = (view) => {
						if (stopped) return;
						setJob(view);
						if (view.status === "running") return;
						stopped = true;
						source?.close();
						setJobBusy(false);
						if (view.status === "failed" && view.error !== void 0) setActionError(new GitApiError(view.error.code, view.error.message, view.error.detail));
						setRefreshKey((key) => key + 1);
					};
					const poll = async () => {
						if (stopped) return;
						try {
							const view = await runtime.job(id);
							finish(view);
							if (!stopped) setTimeout(() => {
								poll();
							}, 700);
						} catch (error) {
							if (stopped) return;
							setActionError(toApiError$1(error));
							setJobBusy(false);
						}
					};
					if (typeof EventSource === "undefined") {
						poll();
						return;
					}
					source = new EventSource(`/plugin-git-workspace/events?job=${encodeURIComponent(id)}`);
					source.onmessage = (event) => {
						try {
							finish(JSON.parse(String(event.data)));
						} catch {}
					};
					source.onerror = () => {
						source?.close();
						source = void 0;
						poll();
					};
				};
				/** Start one long action and follow its job. */
				const runJob = async (action, confirmToken) => {
					if (workspaceId === null || jobBusy) return;
					setJobBusy(true);
					setActionError(null);
					try {
						const result = await runtime.action(action, confirmToken);
						if (result.job === void 0) {
							setJobBusy(false);
							setRefreshKey((key) => key + 1);
							return;
						}
						watchJob(result.job.id);
					} catch (error) {
						setActionError(toApiError$1(error));
						setJobBusy(false);
					}
				};
				/** Push the current branch, defining its upstream on first use. */
				const pushCurrent = () => {
					if (workspaceId === null || snapshot === null) return;
					const branch = snapshot.head.branch;
					if (branch === null) {
						setActionError(new GitApiError("detached-head", "HEAD is detached"));
						return;
					}
					const remote = snapshot.remotes[0]?.name;
					const needsUpstream = snapshot.head.upstream === null;
					if (needsUpstream && remote === void 0) {
						setActionError(new GitApiError("no-upstream", "no remote is configured"));
						return;
					}
					runJob({
						kind: "push",
						workspaceId,
						...needsUpstream && remote !== void 0 ? {
							remote,
							branch,
							setUpstream: true
						} : {}
					});
				};
				/** Force-push the current branch after the server issues an L3 token. */
				const pushForceCurrent = async () => {
					if (workspaceId === null || snapshot === null) return;
					const branch = snapshot.head.branch;
					if (branch === null) {
						setActionError(new GitApiError("detached-head", "HEAD is detached"));
						return;
					}
					const remote = snapshot.remotes[0]?.name;
					const action = {
						kind: "push",
						workspaceId,
						branch,
						forceWithLease: true,
						...remote === void 0 ? {} : { remote }
					};
					try {
						const confirmation = await runtime.confirm(action);
						await runJob(action, confirmation.token);
					} catch (error) {
						setActionError(toApiError$1(error));
					}
				};
				/** Load the push preview, then show the dialog. */
				const openPushPreview = async () => {
					if (workspaceId === null) return;
					setPushOpen(true);
					setPushPreviewLoading(true);
					setPushPreview(null);
					setPushPreviewError(null);
					setPushForce(false);
					try {
						const result = await runtime.pushPreview(workspaceId);
						setPushPreview(result.preview);
					} catch (error) {
						setPushPreviewError(toApiError$1(error).message);
					} finally {
						setPushPreviewLoading(false);
					}
				};
				/** Run one write action that needs no dialog and refresh the views. */
				const runSimple = async (action) => {
					if (workspaceId === null) return;
					setActionError(null);
					try {
						await runtime.action(action);
						setSelectedHash(null);
						setRefreshKey((key) => key + 1);
					} catch (error) {
						setActionError(toApiError$1(error));
					}
				};
				/** Abort the merge/rebase/cherry-pick/revert currently in progress. */
				const abortOperation = () => {
					if (workspaceId === null || snapshot === null) return;
					const operation = snapshot.head.operation;
					if (operation === "none" || operation === "bisect") return;
					runSimple({
						kind: "abortOperation",
						workspaceId,
						operation: operation === "rebase-apply" ? "rebase" : operation
					});
				};
				/** Continue the merge/rebase/cherry-pick/revert after conflicts were resolved. */
				const continueOperation = () => {
					if (workspaceId === null || snapshot === null) return;
					const operation = snapshot.head.operation;
					if (operation === "none" || operation === "bisect") return;
					runSimple({
						kind: "continueOperation",
						workspaceId,
						operation: operation === "rebase-apply" ? "rebase" : operation
					});
				};
				/** Confirm and run a reset to the selected commit. */
				const confirmReset = async () => {
					if (workspaceId === null || resetTarget === null || resetBusy) return;
					setResetBusy(true);
					setResetError(null);
					try {
						const action = {
							kind: "reset",
							workspaceId,
							hash: resetTarget,
							mode: resetMode
						};
						const confirmation = await runtime.confirm(action);
						await runtime.action(action, confirmation.token);
						setResetTarget(null);
						setSelectedHash(null);
						setRefreshKey((key) => key + 1);
					} catch (error) {
						setResetError(toApiError$1(error));
					} finally {
						setResetBusy(false);
					}
				};
				/** Create a lightweight tag on the selected commit. */
				const confirmTag = async () => {
					if (workspaceId === null || tagTarget === null || tagBusy) return;
					const name = tagName.trim();
					if (name === "") return;
					setTagBusy(true);
					setTagError(null);
					try {
						await runtime.action({
							kind: "tagCreate",
							workspaceId,
							name,
							hash: tagTarget
						});
						setTagTarget(null);
						setTagName("");
						setRefreshKey((key) => key + 1);
					} catch (error) {
						setTagError(toApiError$1(error));
					} finally {
						setTagBusy(false);
					}
				};
				/** Delete a tag after the server-issued confirmation. */
				const confirmTagDelete = async () => {
					if (workspaceId === null || tagDeleteTarget === null || tagDeleteBusy) return;
					setTagDeleteBusy(true);
					setTagDeleteError(null);
					try {
						const action = {
							kind: "tagDelete",
							workspaceId,
							name: tagDeleteTarget
						};
						const confirmation = await runtime.confirm(action);
						await runtime.action(action, confirmation.token);
						setTagDeleteTarget(null);
						setRefreshKey((key) => key + 1);
					} catch (error) {
						setTagDeleteError(toApiError$1(error));
					} finally {
						setTagDeleteBusy(false);
					}
				};
				/** Confirm and run a forced push (--force-with-lease). */
				const confirmForcePush = async () => {
					if (workspaceId === null || forcePushTarget === null || forcePushBusy) return;
					setForcePushBusy(true);
					setForcePushError(null);
					try {
						const remote = snapshot?.remotes[0]?.name;
						const action = {
							kind: "push",
							workspaceId,
							branch: forcePushTarget,
							forceWithLease: true,
							...remote === void 0 ? {} : { remote }
						};
						const confirmation = await runtime.confirm(action);
						setForcePushTarget(null);
						await runJob(action, confirmation.token);
					} catch (error) {
						setForcePushError(toApiError$1(error));
					} finally {
						setForcePushBusy(false);
					}
				};
				/** Show the merge/rebase choice, preselected with the last used mode. */
				const openUpdate = () => {
					if (workspaceId === null) return;
					setUpdateDialog({ mode: readUpdateMode() });
				};
				const confirmUpdate = () => {
					if (updateDialog === null || workspaceId === null) return;
					const mode = updateDialog.mode;
					writeUpdateMode(mode);
					setUpdateDialog(null);
					runJob({
						kind: "update",
						workspaceId,
						mode
					});
				};
				react.useEffect(() => {
					writeStored(PANEL_OPEN_KEY, "true");
					return () => {
						writeStored(PANEL_OPEN_KEY, "false");
					};
				}, []);
				react.useEffect(() => {
					writeStored(TAB_KEY, tab);
				}, [tab]);
				react.useEffect(() => {
					if (workspaceId === null) {
						setSnapshot(null);
						setSnapshotLoading(false);
						return;
					}
					let stopped = false;
					const controller = new AbortController();
					let timer;
					setSnapshotLoading(true);
					const tick = async () => {
						try {
							const result = await runtime.snapshot(workspaceId, controller.signal);
							if (stopped) return;
							setSnapshot(result.snapshot);
							setSnapshotError(null);
							appendCommands(result.commands);
						} catch (error) {
							if (stopped || isAbortError$2(error)) return;
							setSnapshotError(toApiError$1(error));
						} finally {
							if (stopped) return;
							setSnapshotLoading(false);
							timer = setTimeout(tick, document.visibilityState === "hidden" ? POLL_HIDDEN_MS$1 : POLL_VISIBLE_MS$1);
						}
					};
					tick();
					const onVisibility = () => {
						if (document.visibilityState !== "visible") return;
						if (timer !== void 0) clearTimeout(timer);
						tick();
					};
					document.addEventListener("visibilitychange", onVisibility);
					return () => {
						stopped = true;
						controller.abort();
						if (timer !== void 0) clearTimeout(timer);
						document.removeEventListener("visibilitychange", onVisibility);
					};
				}, [
					workspaceId,
					refreshKey,
					appendCommands
				]);
				react.useEffect(() => {
					const timer = setTimeout(() => setQuery(queryInput.trim()), 300);
					return () => clearTimeout(timer);
				}, [queryInput]);
				react.useEffect(() => {
					if (workspaceId === null) {
						setLog({
							commits: [],
							hasMore: false
						});
						return;
					}
					let stopped = false;
					const controller = new AbortController();
					setLogLoading(true);
					setSelectedHash(null);
					setDetail(null);
					setSelectedFile(null);
					setDiff(null);
					const request = {
						workspaceId,
						limit: 50,
						...branchFilter === null ? {} : { ref: branchFilter },
						...query === "" ? {} : { query }
					};
					runtime.log(request, controller.signal).then((page) => {
						if (stopped) return;
						setLog({
							commits: page.commits,
							hasMore: page.hasMore
						});
						setLogError(null);
						appendCommands(page.commands);
					}).catch((error) => {
						if (stopped || isAbortError$2(error)) return;
						setLogError(toApiError$1(error));
					}).finally(() => {
						if (!stopped) setLogLoading(false);
					});
					return () => {
						stopped = true;
						controller.abort();
					};
				}, [
					workspaceId,
					branchFilter,
					query,
					refreshKey,
					appendCommands
				]);
				react.useEffect(() => {
					setSelectedFile(null);
					setDiff(null);
					if (workspaceId === null || selectedHash === null) {
						setDetail(null);
						return;
					}
					let stopped = false;
					const controller = new AbortController();
					setDetailLoading(true);
					runtime.commit(workspaceId, selectedHash, controller.signal).then((result) => {
						if (stopped) return;
						setDetail(result.commit);
						setDetailError(null);
						appendCommands(result.commands);
						const pending = pendingFileRef.current;
						pendingFileRef.current = null;
						const restored = pending !== null && result.commit.files.some((file) => file.path === pending);
						const first = result.commit.files[0];
						if (restored) setSelectedFile(pending);
						else if (first !== void 0) setSelectedFile(first.path);
					}).catch((error) => {
						if (stopped || isAbortError$2(error)) return;
						setDetailError(toApiError$1(error));
					}).finally(() => {
						if (!stopped) setDetailLoading(false);
					});
					return () => {
						stopped = true;
						controller.abort();
					};
				}, [
					workspaceId,
					selectedHash,
					appendCommands
				]);
				react.useEffect(() => {
					if (diffRange !== null) return void 0;
					if (workspaceId === null || selectedHash === null || selectedFile === null) {
						setDiff(null);
						return;
					}
					let stopped = false;
					const controller = new AbortController();
					setDiffLoading(true);
					runtime.diff({
						workspaceId,
						hash: selectedHash,
						file: selectedFile,
						context: 3
					}, controller.signal).then((result) => {
						if (stopped) return;
						setDiff(parseUnifiedDiff(result.patch, selectedFile, result.truncated));
						setDiffError(null);
						appendCommands(result.commands);
					}).catch((error) => {
						if (stopped || isAbortError$2(error)) return;
						setDiffError(toApiError$1(error));
					}).finally(() => {
						if (!stopped) setDiffLoading(false);
					});
					return () => {
						stopped = true;
						controller.abort();
					};
				}, [
					workspaceId,
					selectedHash,
					selectedFile,
					appendCommands,
					diffRange
				]);
				const loadMore = () => {
					if (workspaceId === null || logLoadingMore) return;
					const controller = new AbortController();
					setLogLoadingMore(true);
					runtime.log({
						workspaceId,
						limit: 50,
						skip: log.commits.length,
						...branchFilter === null ? {} : { ref: branchFilter },
						...query === "" ? {} : { query }
					}, controller.signal).then((page) => {
						setLog((previous) => ({
							commits: [...previous.commits, ...page.commits],
							hasMore: page.hasMore
						}));
						appendCommands(page.commands);
					}).catch((error) => {
						if (!isAbortError$2(error)) setLogError(toApiError$1(error));
					}).finally(() => {
						setLogLoadingMore(false);
					});
				};
				const selectWorkspace = (next) => {
					setChoice(next);
					writeStored(WORKSPACE_KEY, next);
					setSnapshot(null);
					setBranchFilter(null);
					setSelectedHash(null);
					setDetail(null);
					setDiff(null);
				};
				const selectBranch = (ref) => {
					setBranchFilter(ref);
				};
				const graph = react.useMemo(() => computeGraph(log.commits), [log.commits]);
				const banner = [
					snapshotError,
					logError,
					detailError,
					diffError,
					actionError
				].filter((error) => error !== null)[0] ?? null;
				const head = snapshot?.head ?? null;
				const branches = snapshot?.branches ?? [];
				const isNoRepo = snapshotError?.code === "not-a-repository";
				const worktreeRoot = snapshot?.repo.isWorktree === true ? snapshot.repo.root : void 0;
				const status = snapshot === null ? null : [
					head?.branch ?? (head?.detached === true ? "HEAD 已分离" : "HEAD"),
					head?.upstream === null || head?.upstream === void 0 ? null : `↑${head.upstream.ahead} ↓${head.upstream.behind}`,
					snapshot.counts.staged + snapshot.counts.unstaged + snapshot.counts.untracked + snapshot.counts.conflicted > 0 ? `本地更改 ${snapshot.counts.staged + snapshot.counts.unstaged + snapshot.counts.untracked + snapshot.counts.conflicted}` : "工作树干净"
				].filter((part) => part !== null).join("  ·  ");
				const branchTree = react.createElement(BranchTree, {
					head: head ?? {
						oid: null,
						branch: null,
						detached: false,
						unborn: false,
						upstream: null,
						operation: "none"
					},
					branches,
					selectedRef: branchFilter,
					onSelect: (ref) => {
						selectBranch(ref);
						setOverlay(null);
					},
					onCheckout: (ref) => {
						checkoutBranch(ref);
					},
					onCreateBranch: (start) => openBranchDialog({
						kind: "create",
						...start === void 0 ? {} : { start }
					}, ""),
					onRenameBranch: (name) => openBranchDialog({
						kind: "rename",
						branch: name
					}, name),
					onDeleteBranch: (name) => openBranchDialog({
						kind: "delete",
						branch: name
					}, ""),
					onMergeBranch: (ref) => {
						if (workspaceId !== null) runSimple({
							kind: "merge",
							workspaceId,
							ref
						});
					},
					onRebaseBranch: (ref) => {
						if (workspaceId !== null) runSimple({
							kind: "rebase",
							workspaceId,
							onto: ref
						});
					},
					onDeleteTag: (name) => {
						setTagDeleteTarget(name);
						setTagDeleteError(null);
					},
					onForcePush: (name) => {
						setForcePushTarget(name);
						setForcePushError(null);
					}
				});
				const commitDetailPane = react.createElement(DetailPane, {
					detail,
					loading: detailLoading,
					selectedFile,
					diff,
					diffLoading,
					onSelectFile: selectedOids.length > 1 ? selectMergedFile : setSelectedFile,
					...mergedFiles === null ? {} : {
						mergedFiles,
						selectedCount: selectedOids.length
					}
				});
				const openLogDrawer = (kind, title) => react.createElement("div", { className: "dgw-drawer" }, react.createElement("div", { className: "dgw-drawerHead" }, react.createElement("button", {
					className: "dgw-backBtn",
					type: "button",
					onClick: () => {
						setOverlay(null);
					}
				}, "← 返回"), react.createElement("span", { className: "dgw-drawerTitle" }, title)), react.createElement("div", { className: "dgw-drawerBody" }, kind === "tree" ? branchTree : commitDetailPane));
				return react.createElement("div", {
					className: "dgw",
					ref: measured.ref,
					"data-compact": compactHeader ? "true" : "false",
					"data-panes": paneMode
				}, react.createElement("style", null, CSS), react.createElement("div", { className: "dgw-head" }, react.createElement("span", { className: "dgw-brand" }, react.createElement(GitPanelIcon, {
					size: 16,
					active: true
				}), compactHeader ? null : react.createElement("span", null, "Git")), items.length === 0 ? null : react.createElement("select", {
					className: "dgw-select",
					value: workspaceId ?? "",
					onChange: (event) => selectWorkspace(event.target.value),
					"aria-label": "选择工作区"
				}, ...items.map((item) => react.createElement("option", {
					key: item.workspaceId,
					value: item.workspaceId
				}, item.title || item.path))), worktreeRoot === void 0 ? null : react.createElement(WorktreeBadge, { root: worktreeRoot }), react.createElement("span", { className: "dgw-spacer" }), compactHeader || status === null ? null : react.createElement("span", { className: "dgw-status" }, status), react.createElement("button", {
					className: "dgw-iconBtn",
					type: "button",
					title: "刷新",
					"aria-label": "刷新",
					onClick: retry,
					disabled: workspaceId === null || snapshotLoading
				}, react.createElement(RefreshIcon, { size: 14 })), react.createElement("button", {
					className: "dgw-iconBtn",
					type: "button",
					title: "下载远端状态（fetch）：只更新远端跟踪分支，不修改工作区或本地分支",
					"aria-label": "下载远端状态",
					disabled: workspaceId === null || jobBusy,
					onClick: () => {
						if (workspaceId !== null) runJob({
							kind: "fetch",
							workspaceId,
							all: true
						});
					}
				}, react.createElement(FetchIcon, { size: 14 })), react.createElement("button", {
					className: "dgw-iconBtn",
					type: "button",
					title: "更新当前分支：先下载远端状态，再按弹窗选择合并或变基",
					"aria-label": "更新当前分支",
					disabled: workspaceId === null || jobBusy || snapshot === null,
					onClick: openUpdate
				}, react.createElement(RefreshIcon, { size: 14 })), react.createElement("button", {
					className: "dgw-iconBtn",
					type: "button",
					title: "推送（push）",
					"aria-label": "推送",
					disabled: workspaceId === null || jobBusy || snapshot === null,
					onClick: () => {
						openPushPreview();
					}
				}, react.createElement(PushIcon, { size: 14 }))), react.createElement("div", {
					className: "dgw-tabs",
					role: "tablist"
				}, react.createElement("button", {
					className: tab === "commit" ? "dgw-tab dgw-tab--active" : "dgw-tab",
					type: "button",
					role: "tab",
					"aria-selected": tab === "commit",
					onClick: () => {
						setTab("commit");
						setOverlay(null);
					}
				}, "提交"), react.createElement("button", {
					className: tab === "log" ? "dgw-tab dgw-tab--active" : "dgw-tab",
					type: "button",
					role: "tab",
					"aria-selected": tab === "log",
					onClick: () => {
						setTab("log");
						setOverlay(null);
					}
				}, "日志"), react.createElement("button", {
					className: tab === "console" ? "dgw-tab dgw-tab--active" : "dgw-tab",
					type: "button",
					role: "tab",
					"aria-selected": tab === "console",
					onClick: () => {
						setTab("console");
						setOverlay(null);
					}
				}, "控制台")), react.createElement(ErrorBanner, {
					error: banner,
					onRetry: retry
				}), workspaceId === null ? react.createElement("div", { className: "dgw-empty" }, react.createElement("div", { className: "dgw-emptyBox" }, react.createElement("div", null, "选择工作区以查看 Git 状态"))) : isNoRepo ? react.createElement(NoRepo, { onRetry: retry }) : react.createElement("div", { className: "dgw-body" }, tab === "commit" ? snapshot === null ? react.createElement("div", { className: "dgw-loading" }, "正在读取仓库状态…") : react.createElement(CommitPane, {
					runtime,
					workspaceId,
					snapshot,
					onChanged: () => setRefreshKey((key) => key + 1)
				}) : tab === "console" ? react.createElement(ConsolePane, { commands }) : react.createElement("div", { className: "dgw-logLayout" }, paneMode === "one" ? null : react.createElement("div", {
					className: "dgw-treeCol",
					style: {
						width: logColumns.tree,
						flexBasis: logColumns.tree
					}
				}, branchTree), paneMode === "three" ? react.createElement("div", {
					className: "dgw-splitter",
					role: "separator",
					"aria-orientation": "vertical",
					title: "拖动调整分支树宽度",
					onPointerDown: (event) => startColumnDrag("tree", event)
				}) : null, react.createElement(LogList, {
					commits: log.commits,
					graph,
					selectedOid: selectedHash,
					onSelectionChange: setSelectedOids,
					branchLabel: branchFilter,
					query: queryInput,
					loading: logLoading,
					hasMore: log.hasMore,
					leading: paneMode === "one" ? react.createElement("button", {
						className: "dgw-leadBtn",
						type: "button",
						onClick: () => {
							setOverlay("tree");
						}
					}, "分支") : void 0,
					onSelect: (oid) => {
						setSelectedHash(oid);
						if (paneMode !== "three") setOverlay("detail");
					},
					onQueryChange: setQueryInput,
					onClearBranch: () => setBranchFilter(null),
					onLoadMore: loadMore,
					onCherryPick: (oid) => {
						if (workspaceId !== null) runSimple({
							kind: "cherryPick",
							workspaceId,
							hash: oid
						});
					},
					onRevert: (oid) => {
						if (workspaceId !== null) runSimple({
							kind: "revert",
							workspaceId,
							hash: oid
						});
					},
					onReset: (oid) => {
						setResetTarget(oid);
						setResetMode("mixed");
						setResetError(null);
					},
					onTagCreate: (oid) => {
						setTagTarget(oid);
						setTagName("");
						setTagError(null);
					}
				}), paneMode === "three" ? react.createElement("div", {
					className: "dgw-splitter",
					role: "separator",
					"aria-orientation": "vertical",
					title: "拖动调整提交详情宽度",
					onPointerDown: (event) => startColumnDrag("detail", event)
				}) : null, paneMode === "three" ? react.createElement("div", {
					className: "dgw-detailCol",
					style: {
						width: logColumns.detail,
						flexBasis: logColumns.detail
					}
				}, commitDetailPane) : null, paneMode !== "three" && overlay === "detail" ? openLogDrawer("detail", "提交详情") : null, paneMode === "one" && overlay === "tree" ? openLogDrawer("tree", "分支") : null)), snapshot === null ? null : react.createElement("div", { className: snapshot.stale ? "dgw-statusBar dgw-statusBar--warn" : "dgw-statusBar" }, react.createElement("span", null, snapshot.repo.root), snapshot.head.operation !== "none" ? react.createElement(react.Fragment, null, react.createElement("span", null, `正在${snapshot.head.operation}…`), react.createElement("button", {
					className: "dgw-retry",
					type: "button",
					onClick: continueOperation
				}, "继续"), react.createElement("button", {
					className: "dgw-retry",
					type: "button",
					onClick: abortOperation
				}, "中止操作")) : null, react.createElement("span", null, `分支 ${branches.filter((branch) => branch.type === "local").length} · 远程 ${branches.filter((branch) => branch.type === "remote").length}`), job === null ? null : react.createElement("span", { className: "dgw-job" }, `${jobLabel(job.kind)}${job.status === "running" ? "：进行中" : job.status === "done" ? "：完成" : job.status === "cancelled" ? "：已取消" : "：失败"}`, job.status === "running" && job.lines.length > 0 ? `  ${job.lines[job.lines.length - 1] ?? ""}` : ""), job !== null && job.status === "running" ? react.createElement("button", {
					className: "dgw-retry",
					type: "button",
					onClick: () => {
						runtime.cancelJob(job.id).catch((error) => setActionError(toApiError$1(error)));
					}
				}, "取消") : null, react.createElement("span", null, snapshot.truncated ? "结果已截断" : `更新于 ${formatWhen(new Date(snapshot.takenAt).toISOString())}`)), branchPrompt === null ? null : react.createElement(BranchDialog, {
					prompt: branchPrompt,
					value: branchValue,
					force: branchForce,
					busy: branchBusy,
					error: branchError,
					onValue: setBranchValue,
					onForce: setBranchForce,
					onCancel: () => {
						if (!branchBusy) setBranchPrompt(null);
					},
					onConfirm: () => {
						submitBranchDialog();
					}
				}), resetTarget === null ? null : react.createElement(ResetDialog, {
					hash: resetTarget,
					mode: resetMode,
					busy: resetBusy,
					error: resetError,
					onMode: setResetMode,
					onCancel: () => {
						if (!resetBusy) setResetTarget(null);
					},
					onConfirm: () => {
						confirmReset();
					}
				}), tagTarget === null ? null : react.createElement(TagDialog, {
					hash: tagTarget,
					value: tagName,
					busy: tagBusy,
					error: tagError,
					onValue: setTagName,
					onCancel: () => {
						if (!tagBusy) setTagTarget(null);
					},
					onConfirm: () => {
						confirmTag();
					}
				}), tagDeleteTarget === null ? null : react.createElement(TagDeleteDialog, {
					name: tagDeleteTarget,
					busy: tagDeleteBusy,
					error: tagDeleteError,
					onCancel: () => {
						if (!tagDeleteBusy) setTagDeleteTarget(null);
					},
					onConfirm: () => {
						confirmTagDelete();
					}
				}), forcePushTarget === null ? null : react.createElement(ForcePushDialog, {
					branch: forcePushTarget,
					busy: forcePushBusy,
					error: forcePushError,
					onCancel: () => {
						if (!forcePushBusy) setForcePushTarget(null);
					},
					onConfirm: () => {
						confirmForcePush();
					}
				}), updateDialog === null ? null : react.createElement(UpdateDialog, {
					mode: updateDialog.mode,
					busy: jobBusy,
					canReset: upstreamOid !== null,
					onMode: (mode) => setUpdateDialog({ mode }),
					onReset: () => {
						if (upstreamOid === null) return;
						setUpdateDialog(null);
						setResetTarget(upstreamOid);
						setResetMode("hard");
						setResetError(null);
					},
					onCancel: () => setUpdateDialog(null),
					onConfirm: confirmUpdate
				}), pushOpen ? react.createElement(PushDialog, {
					branch: snapshot?.head.branch ?? "",
					remote: snapshot?.remotes[0]?.name ?? null,
					upstream: snapshot?.head.upstream?.ref ?? null,
					preview: pushPreview,
					loading: pushPreviewLoading,
					error: pushPreviewError,
					busy: jobBusy,
					canForce: snapshot?.head.upstream !== null,
					force: pushForce,
					onForce: setPushForce,
					loadCommit: async (oid) => {
						if (workspaceId === null) throw new Error("no workspace");
						return (await runtime.commit(workspaceId, oid)).commit;
					},
					onPush: () => {
						setPushOpen(false);
						if (pushForce) pushForceCurrent();
						else pushCurrent();
					},
					onCancel: () => {
						if (!jobBusy) setPushOpen(false);
					}
				}) : null);
			};
		}
		// src/git-workspace/window/rightbar/ids.ts
		/**
		* Identifiers for the Git right-column page.
		*
		* The type id carries this package's own namespace (the same convention as the
		* Session map tab types): a tab type's `id` is the key its body registers under
		* in `sidebar.right.pane.tab`, so it has to stay unique across every package
		* that contributes one. The kind is the discriminator `sidebarRight.openTab`
		* names.
		*
		* @module dsh-session-map/git-workspace/window/rightbar/ids
		*/
		/** Kind (the `openTab` discriminator) of the Git right-column page. */
		const GIT_RIGHTBAR_KIND = "git-window";
		/** Tab-type id the page body registers under. */
		const GIT_RIGHTBAR_TYPE_ID = "dsh-session-map.git";
		/** Session-header launcher id. */
		const GIT_RIGHTBAR_HEADER_ID = "git-window-launcher";
		// src/git-workspace/window/rightbar/css.ts
		/**
		* Layout stylesheet of the Git right-column page.
		*
		* It is concatenated after the shared `CSS` string (which owns the `--dgw-*`
		* semantic colours and the `.dgw-*` component classes), so this file only adds
		* the page's own boxes. Every value rides a Harness theme token.
		*
		* @module dsh-session-map/git-workspace/window/rightbar/css
		*/
		const RIGHTBAR_CSS = `
.dgw-rb { position: relative; display: flex; flex-direction: column; height: 100%; min-height: 0; }
.dgw-rb__top {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 34px;
  flex: 0 0 auto;
  padding: 0 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  overflow: hidden;
}
.dgw-rb__chip {
  flex: 0 0 auto;
  font-size: 11px;
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  white-space: nowrap;
}
.dgw-rb__chip--worktree {
  background: transparent;
  border: 1px solid var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-brand-primary);
}
.dgw-rb__repo {
  min-width: 0;
  max-width: 180px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dgw-rb__main { display: flex; flex: 1 1 auto; min-height: 0; }
.dgw-rb__commitCol {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  min-width: 280px;
  min-height: 0;
  border-right: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
}
.dgw-rb__commitCol > .dgw-commit { flex: 1 1 auto; min-height: 0; }
.dgw-rb__vsplit {
  flex: 0 0 6px;
  width: 6px;
  cursor: col-resize;
  border-left: 1px solid var(--dsw-alias-border-l1);
  border-right: 1px solid var(--dsw-alias-border-l1);
}
.dgw-rb__vsplit:hover { background: var(--dsw-alias-brand-primary); opacity: .35; }
.dgw-rb__diff { display: flex; flex-direction: column; flex: 1 1 auto; min-width: 0; min-height: 0; }
.dgw-rb__diffHead {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 32px;
  flex: 0 0 auto;
  padding: 0 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  overflow: hidden;
}
.dgw-rb__diffTitle { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 45%; }
.dgw-rb__diffDir {
  min-width: 0;
  font-size: 11px;
  color: var(--dsw-alias-label-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dgw-rb__diffScroll { flex: 1 1 auto; min-height: 0; overflow: auto; background: var(--dsw-alias-bg-base); }
.dgw-rb__splitter {
  flex: 0 0 6px;
  height: 6px;
  cursor: row-resize;
  border-top: 1px solid var(--dsw-alias-border-l1);
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.dgw-rb__splitter:hover { background: var(--dsw-alias-brand-primary); opacity: .35; }
.dgw-rb__log { flex: 0 0 auto; display: flex; flex-direction: column; min-height: 120px; background: var(--dsw-alias-bg-base); }
.dgw-rb__logHead {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 30px;
  flex: 0 0 auto;
  padding: 0 8px 0 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
}
.dgw-rb__logBody { position: relative; flex: 1 1 auto; display: flex; min-height: 0; }
/* The log's branch tree and detail column own their adjustable width; the
   commit list in the middle takes the rest. */
.dgw-rb__logTree { flex: 0 0 auto; display: flex; flex-direction: column; min-height: 0; min-width: 0; }
.dgw-rb__logTree > .dgw-tree { width: 100%; flex: 1 1 auto; min-width: 0; }
.dgw-rb__logDetails { flex: 0 0 auto; display: flex; flex-direction: column; min-height: 0; min-width: 0; }
.dgw-rb__logDetails > .dgw-rb__details { width: 100%; flex: 1 1 auto; min-width: 0; min-height: 0; border-left: 0; }
.dgw-rb__details {
  flex: 0 0 250px;
  width: 250px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  min-height: 0;
  border-left: 1px solid var(--dsw-alias-border-l1);
}
.dgw-rb__detailsHead {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  flex: 0 0 auto;
}
/* Files above, message below, with a draggable split between them. */
.dgw-rb__detailsBody { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
.dgw-rb__detailsFiles { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 8px 10px; }
.dgw-rb__detailsSplit {
  flex: 0 0 6px;
  height: 6px;
  cursor: row-resize;
  background: var(--dsw-alias-bg-layer-1);
  border-top: 1px solid var(--dsw-alias-border-l1);
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.dgw-rb__detailsSplit:hover { background: color-mix(in srgb, #4f9cf9 30%, transparent); }
.dgw-rb__detailsMessage {
  flex: 0 0 auto;
  min-height: 0;
  overflow: auto;
  padding: 8px 10px;
  box-sizing: border-box;
}
/* One-line hint pinned under both panes. */
.dgw-rb__detailsDiff {
  flex: 0 0 auto;
  padding: 6px 12px;
  border-top: 1px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dgw-rb__detailsHint { overflow: hidden; text-overflow: ellipsis; }
.dgw-rb__drawer {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  background: var(--dsw-alias-bg-layer-1);
}
.dgw-rb__drawer .dgw-rb__details { flex: 1 1 auto; width: auto; border-left: none; }
.dgw-rb__drawerHead {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 30px;
  flex: 0 0 auto;
  padding: 0 8px 0 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.dgw-rb__status {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px 10px;
  min-height: 22px;
  flex: 0 0 auto;
  padding: 3px 10px;
  border-top: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
}
.dgw-rb__status > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
/* 窄档：提交面板搬进抽屉，抽屉里的提交面板占满剩余高度。 */
.dgw-rb__main { position: relative; }
.dgw-rb__commitDrawerBody { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
.dgw-rb__commitDrawerBody > .dgw-commit { flex: 1 1 auto; min-height: 0; }
.dgw-rb__empty {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  text-align: center;
}
.dgw-rb__emptyBox { display: flex; flex-direction: column; align-items: center; gap: 6px; max-width: 320px; }
.dgw-iconBtn--active { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }

/* Labelled header actions: glyph + short word, with the long explanation in the
   native tooltip. Narrow right-column panes keep only the glyphs. */
.dgw-rb__tool {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 6px;
  flex: 0 0 auto;
  border: 1px solid transparent;
  border-radius: 4px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
}
.dgw-rb__tool:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.dgw-rb__tool:disabled { opacity: .45; cursor: default; }
.dgw-rb__tool--active { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.dgw-rb__toolText { font-size: 11px; }
.dgw-rb__top--compact .dgw-rb__toolText { display: none; }
.dgw-rb__top--compact .dgw-rb__tool { padding: 0 5px; }
.dgw-rb__top--compact { gap: 4px; }

/* Text-only actions where the label beats a glyph: opening and closing the
   commit-detail drawer. */
.dgw-rb__textBtn {
  flex: 0 0 auto;
  height: 22px;
  padding: 0 8px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 4px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11px;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
}
.dgw-rb__textBtn:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.dgw-rb__textBtn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.dgw-rb__textBtn--active { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary); }

/* The commit form is designed for the wide main panel. Inside the narrow
   right-column pane its row must wrap into stable lines instead of shrinking
   every label/button until the characters stack vertically. */
.dgw-rb .dgw-commitForm { padding: 8px; gap: 6px; }
.dgw-rb .dgw-commitForm .dgw-formRow { flex-wrap: wrap; align-items: center; gap: 6px 8px; }
.dgw-rb .dgw-commitForm .dgw-label,
.dgw-rb .dgw-commitForm .dgw-btn,
.dgw-rb .dgw-commitForm .dgw-meta { flex: 0 0 auto; white-space: nowrap; }
.dgw-rb .dgw-commitForm .dgw-btn { padding: 0 8px; }
.dgw-rb .dgw-commitForm .dgw-spacer { flex: 1 1 100%; height: 0; }
.dgw-rb .dgw-commitForm .dgw-meta { margin-left: auto; }
.dgw-rb .dgw-commitForm .dgw-textarea { min-height: 52px; max-height: 120px; }

/* 触屏：顶部动作与抽屉按钮抬到 32px，仓库名与状态条换行，整页不再藏着任何只在悬停时出现的按钮。 */
@media (hover: none), (pointer: coarse) {
  .dgw-rb__tool { height: 32px; padding: 0 8px; }
  .dgw-rb__textBtn { height: 32px; padding: 0 10px; }
  .dgw-rb__chip { font-size: 11.5px; }
  .dgw-rb__drawerHead { min-height: 40px; }
  .dgw-rb .dgw-rowMenu { opacity: 1; width: 28px; height: 28px; }
  .dgw-rb .dgw-row { height: 36px; }
  .dgw-rb .dgw-changeRow { height: 32px; }
  .dgw-rb .dgw-splitter,
  .dgw-rb__vsplit,
  .dgw-rb__splitter,
  .dgw-rb__detailsSplit { display: none; }
  .dgw-rb .dgw-searchInput,
  .dgw-rb .dgw-input,
  .dgw-rb .dgw-select,
  .dgw-rb .dgw-textarea { font-size: 16px; }
  .dgw-rb .dgw-btn, .dgw-rb .dgw-leadBtn, .dgw-rb .dgw-retry { min-height: 34px; }
  .dgw-rb .dgw-loadMore { min-height: 40px; }
  .dgw-rb .dgw-modal .dgw-btn { min-height: 36px; }
}
`;
		/** The values a Session starts with before it recorded anything. */
		const DEFAULT_PREFS = {
			commitOpen: null,
			commitWidth: 320,
			logTreeWidth: 240,
			logDetailWidth: 320,
			logHeight: 320,
			diffMode: "auto"
		};
		/** Browser-local key prefix; the Session id follows it. */
		const KEY_PREFIX = "dsh.git-window.rightbar.";
		/** The storage key for one Session. */
		function prefsKey(sessionId) {
			return KEY_PREFIX + sessionId;
		}
		/** Clamp a number into a range, falling back when it is not finite. */
		function clamp(value, min, max, fallback) {
			if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
			return Math.min(Math.max(min, Math.round(value)), max);
		}
		/** Validate one stored document; any malformed field falls back on its own. */
		function sanitize(value) {
			if (typeof value !== "object" || value === null) return DEFAULT_PREFS;
			const record = value;
			const commitOpen = record.commitOpen === true ? true : record.commitOpen === false ? false : null;
			const diffMode = record.diffMode === "unified" || record.diffMode === "side" ? record.diffMode : "auto";
			return {
				commitOpen,
				commitWidth: clamp(record.commitWidth, 280, 520, 320),
				logTreeWidth: clamp(record.logTreeWidth, 180, 420, 240),
				logDetailWidth: clamp(record.logDetailWidth, 240, 560, 320),
				logHeight: clamp(record.logHeight, 140, 2e3, 320),
				diffMode
			};
		}
		/** Read one Session's preferences; a missing or denied store answers defaults. */
		function readPrefs(sessionId) {
			if (typeof localStorage === "undefined") return DEFAULT_PREFS;
			try {
				const raw = localStorage.getItem(prefsKey(sessionId));
				if (raw === null) return DEFAULT_PREFS;
				return sanitize(JSON.parse(raw));
			} catch {
				return DEFAULT_PREFS;
			}
		}
		/** Write one Session's preferences; denial is not an error. */
		function writePrefs(sessionId, prefs) {
			if (typeof localStorage === "undefined") return;
			try {
				localStorage.setItem(prefsKey(sessionId), JSON.stringify(prefs));
			} catch {}
		}
		// src/git-workspace/window/rightbar/model.ts
		/**
		* State machine of the Git right-column page: the same Host round-trips the main
		* panel performs, shaped for a one-page layout (commit panel + diff above, log
		* below).
		*
		* The hook owns every fetch, selection, dialog and job decision, so the
		* presentational layout stays plain props and an SSR test can render it from a
		* fixture. Actions that need panel navigation (fullscreen, closing the tab)
		* stay in the page wrapper: they call services the slot context provides, not
		* the Host routes this module talks to.
		*
		* @module dsh-session-map/git-workspace/window/rightbar/model
		*/
		/** Poll interval while the page is visible. */
		const POLL_VISIBLE_MS = 3e3;
		/** Poll interval after the page has been hidden for a while. */
		const POLL_HIDDEN_MS = 1e4;
		/** Normalize one thrown value. */
		function toApiError(error) {
			return error instanceof GitApiError ? error : new GitApiError("internal", error instanceof Error ? error.message : String(error));
		}
		/** The diff presentation a preference resolves to at this width. */
		function resolveDiffMode(pref, width) {
			if (pref === "unified" || pref === "side") return pref;
			return width >= 700 ? "side" : "unified";
		}
		/** Build the page state machine over one Host runtime and one workspace. */
		function useGitRightbarModel(deps) {
			const { runtime, workspaceId, width, prefs, onPrefs } = deps;
			const [refreshKey, setRefreshKey] = react.useState(0);
			const [snapshot, setSnapshot] = react.useState(null);
			const [snapshotLoading, setSnapshotLoading] = react.useState(false);
			const [snapshotError, setSnapshotError] = react.useState(null);
			const [branchFilter, setBranchFilter] = react.useState(null);
			const [queryInput, setQueryInput] = react.useState("");
			const [query, setQuery] = react.useState("");
			const [commits, setCommits] = react.useState([]);
			const [logHasMore, setLogHasMore] = react.useState(false);
			const [logLoading, setLogLoading] = react.useState(false);
			const [logLoadingMore, setLogLoadingMore] = react.useState(false);
			const [logError, setLogError] = react.useState(null);
			const [selectedOid, setSelectedOid] = react.useState(null);
			const [detail, setDetail] = react.useState(null);
			const [detailLoading, setDetailLoading] = react.useState(false);
			const [detailError, setDetailError] = react.useState(null);
			const [target, setTarget] = react.useState(null);
			const [diff, setDiff] = react.useState(null);
			const [diffLoading, setDiffLoading] = react.useState(false);
			const [diffError, setDiffError] = react.useState(null);
			const [actionError, setActionError] = react.useState(null);
			const [job, setJob] = react.useState(null);
			const [jobBusy, setJobBusy] = react.useState(false);
			const [branchDialog, setBranchDialog] = react.useState(null);
			const [resetDialog, setResetDialog] = react.useState(null);
			const [tagDialog, setTagDialog] = react.useState(null);
			const [tagDeleteDialog, setTagDeleteDialog] = react.useState(null);
			const [forcePushDialog, setForcePushDialog] = react.useState(null);
			const refresh = react.useCallback(() => setRefreshKey((key) => key + 1), []);
			const updatePrefs = react.useCallback((patch) => {
				onPrefs({
					...prefs,
					...patch
				});
			}, [onPrefs, prefs]);
			react.useEffect(() => {
				if (workspaceId === null) {
					setSnapshot(null);
					setSnapshotLoading(false);
					return;
				}
				let stopped = false;
				const controller = new AbortController();
				let timer;
				setSnapshotLoading(true);
				const tick = async () => {
					try {
						const result = await runtime.snapshot(workspaceId, controller.signal);
						if (stopped) return;
						setSnapshot(result.snapshot);
						setSnapshotError(null);
					} catch (error) {
						if (stopped || isAbortError$2(error)) return;
						setSnapshotError(toApiError(error));
					} finally {
						if (stopped) return;
						setSnapshotLoading(false);
						timer = setTimeout(tick, document.visibilityState === "hidden" ? POLL_HIDDEN_MS : POLL_VISIBLE_MS);
					}
				};
				tick();
				const onVisibility = () => {
					if (document.visibilityState !== "visible") return;
					if (timer !== void 0) clearTimeout(timer);
					tick();
				};
				document.addEventListener("visibilitychange", onVisibility);
				return () => {
					stopped = true;
					controller.abort();
					if (timer !== void 0) clearTimeout(timer);
					document.removeEventListener("visibilitychange", onVisibility);
				};
			}, [
				runtime,
				workspaceId,
				refreshKey
			]);
			react.useEffect(() => {
				const timer = setTimeout(() => setQuery(queryInput.trim()), 300);
				return () => clearTimeout(timer);
			}, [queryInput]);
			react.useEffect(() => {
				setSelectedOid(null);
				setDetail(null);
				setTarget(null);
				setDiff(null);
			}, [
				workspaceId,
				branchFilter,
				query
			]);
			react.useEffect(() => {
				if (workspaceId === null) {
					setCommits([]);
					setLogHasMore(false);
					return;
				}
				let stopped = false;
				const controller = new AbortController();
				setLogLoading(true);
				const request = {
					workspaceId,
					limit: 50,
					...branchFilter === null ? {} : { ref: branchFilter },
					...query === "" ? {} : { query }
				};
				runtime.log(request, controller.signal).then((page) => {
					if (stopped) return;
					setCommits(page.commits);
					setLogHasMore(page.hasMore);
					setLogError(null);
				}).catch((error) => {
					if (stopped || isAbortError$2(error)) return;
					setLogError(toApiError(error));
				}).finally(() => {
					if (!stopped) setLogLoading(false);
				});
				return () => {
					stopped = true;
					controller.abort();
				};
			}, [
				runtime,
				workspaceId,
				branchFilter,
				query,
				refreshKey
			]);
			react.useEffect(() => {
				if (workspaceId === null || selectedOid === null) {
					setDetail(null);
					setDetailLoading(false);
					return;
				}
				let stopped = false;
				const controller = new AbortController();
				setDetailLoading(true);
				runtime.commit(workspaceId, selectedOid, controller.signal).then((result) => {
					if (stopped) return;
					setDetail(result.commit);
					setDetailError(null);
					const first = result.commit.files[0];
					if (first !== void 0) setTarget({
						kind: "commit",
						hash: result.commit.oid,
						path: first.path
					});
				}).catch((error) => {
					if (stopped || isAbortError$2(error)) return;
					setDetailError(toApiError(error));
				}).finally(() => {
					if (!stopped) setDetailLoading(false);
				});
				return () => {
					stopped = true;
					controller.abort();
				};
			}, [
				runtime,
				workspaceId,
				selectedOid,
				refreshKey
			]);
			react.useEffect(() => {
				if (workspaceId === null || target === null) {
					setDiff(null);
					setDiffLoading(false);
					return;
				}
				if (target.kind === "change" && target.group === "untracked") {
					setDiff(null);
					setDiffLoading(false);
					setDiffError(null);
					return;
				}
				let stopped = false;
				const controller = new AbortController();
				setDiffLoading(true);
				const request = target.kind === "commit" ? {
					workspaceId,
					hash: target.hash,
					file: target.path,
					context: 3
				} : target.kind === "commitRange" ? {
					workspaceId,
					hash: target.hash,
					from: target.from,
					file: target.path,
					context: 3
				} : {
					workspaceId,
					file: target.path,
					staged: target.group === "staged",
					context: 3
				};
				runtime.diff(request, controller.signal).then((result) => {
					if (stopped) return;
					setDiff(parseUnifiedDiff(result.patch, target.path, result.truncated));
					setDiffError(null);
				}).catch((error) => {
					if (stopped || isAbortError$2(error)) return;
					setDiffError(toApiError(error));
				}).finally(() => {
					if (!stopped) setDiffLoading(false);
				});
				return () => {
					stopped = true;
					controller.abort();
				};
			}, [
				runtime,
				workspaceId,
				target,
				refreshKey
			]);
			react.useEffect(() => {
				setSelectedOid((current) => current !== null && commits.some((commit) => commit.oid === current) ? current : null);
			}, [commits]);
			const runSimple = async (action) => {
				if (workspaceId === null) return;
				setActionError(null);
				try {
					await runtime.action(action);
					refresh();
				} catch (error) {
					setActionError(toApiError(error));
				}
			};
			/** Follow one job through SSE, falling back to polling when the stream fails. */
			const watchJob = react.useCallback((id) => {
				let stopped = false;
				let source;
				const finish = (view) => {
					if (stopped) return;
					setJob(view);
					if (view.status === "running") return;
					stopped = true;
					source?.close();
					setJobBusy(false);
					if (view.status === "failed" && view.error !== void 0) setActionError(new GitApiError(view.error.code, view.error.message, view.error.detail));
					refresh();
				};
				const poll = async () => {
					if (stopped) return;
					try {
						const view = await runtime.job(id);
						finish(view);
						if (!stopped) setTimeout(() => {
							poll();
						}, 700);
					} catch (error) {
						if (stopped) return;
						setActionError(toApiError(error));
						setJobBusy(false);
					}
				};
				if (typeof EventSource === "undefined") {
					poll();
					return;
				}
				source = new EventSource(`/plugin-git-workspace/events?job=${encodeURIComponent(id)}`);
				source.onmessage = (event) => {
					try {
						finish(JSON.parse(String(event.data)));
					} catch {}
				};
				source.onerror = () => {
					source?.close();
					source = void 0;
					poll();
				};
			}, [refresh, runtime]);
			/** Start one long action and follow its job. */
			const runJob = async (action, confirmToken) => {
				if (workspaceId === null || jobBusy) return;
				setJobBusy(true);
				setActionError(null);
				try {
					const result = await runtime.action(action, confirmToken);
					if (result.job === void 0) {
						setJobBusy(false);
						refresh();
						return;
					}
					setJob({
						id: result.job.id,
						kind: action.kind,
						workspaceId,
						status: "running",
						lines: [],
						startedAt: Date.now()
					});
					watchJob(result.job.id);
				} catch (error) {
					setActionError(toApiError(error));
					setJobBusy(false);
				}
			};
			const fetchAll = () => {
				if (workspaceId === null) return;
				runJob({
					kind: "fetch",
					workspaceId,
					all: true
				});
			};
			const updateBranch = (mode) => {
				if (workspaceId === null) return;
				runJob({
					kind: "update",
					workspaceId,
					mode
				});
			};
			const push = (forceWithLease = false) => {
				if (workspaceId === null || snapshot === null) return;
				const branch = snapshot.head.branch;
				if (branch === null) {
					setActionError(new GitApiError("detached-head", "HEAD is detached"));
					return;
				}
				const remote = snapshot.remotes[0]?.name;
				const needsUpstream = snapshot.head.upstream === null;
				if (needsUpstream && remote === void 0) {
					setActionError(new GitApiError("no-upstream", "no remote is configured"));
					return;
				}
				if (forceWithLease) {
					const action = {
						kind: "push",
						workspaceId,
						branch,
						forceWithLease: true,
						...remote === void 0 ? {} : { remote }
					};
					runtime.confirm(action).then(async (confirmation) => {
						await runJob(action, confirmation.token);
					}).catch((error) => {
						setActionError(toApiError(error));
					});
					return;
				}
				runJob({
					kind: "push",
					workspaceId,
					...needsUpstream && remote !== void 0 ? {
						remote,
						branch,
						setUpstream: true
					} : {}
				});
			};
			const cancelJob = () => {
				if (job === null) return;
				runtime.cancelJob(job.id).then(() => {
					setJobBusy(false);
				}).catch((error) => {
					setActionError(toApiError(error));
					setJobBusy(false);
				});
			};
			const continueOperation = () => {
				if (workspaceId === null || snapshot === null) return;
				const operation = snapshot.head.operation;
				if (operation === "none" || operation === "bisect") return;
				runSimple({
					kind: "continueOperation",
					workspaceId,
					operation: operation === "rebase-apply" ? "rebase" : operation
				});
			};
			const abortOperation = () => {
				if (workspaceId === null || snapshot === null) return;
				const operation = snapshot.head.operation;
				if (operation === "none" || operation === "bisect") return;
				runSimple({
					kind: "abortOperation",
					workspaceId,
					operation: operation === "rebase-apply" ? "rebase" : operation
				});
			};
			const openBranchDialog = (prompt, initial) => {
				setBranchDialog({
					prompt,
					value: initial,
					force: false,
					busy: false,
					error: null
				});
			};
			const submitBranchDialog = async () => {
				if (workspaceId === null || branchDialog === null || branchDialog.busy) return;
				const name = branchDialog.value.trim();
				if (branchDialog.prompt.kind !== "delete" && name === "") return;
				setBranchDialog({
					...branchDialog,
					busy: true,
					error: null
				});
				try {
					if (branchDialog.prompt.kind === "create") await runtime.action({
						kind: "createBranch",
						workspaceId,
						name,
						...branchDialog.prompt.start === void 0 ? {} : { start: branchDialog.prompt.start }
					});
					else if (branchDialog.prompt.kind === "rename") await runtime.action({
						kind: "renameBranch",
						workspaceId,
						from: branchDialog.prompt.branch ?? "",
						to: name
					});
					else {
						const action = {
							kind: "deleteBranch",
							workspaceId,
							name: branchDialog.prompt.branch ?? "",
							force: branchDialog.force
						};
						const confirmation = await runtime.confirm(action);
						await runtime.action(action, confirmation.token);
					}
					setBranchDialog(null);
					refresh();
				} catch (error) {
					setBranchDialog((current) => current === null ? null : {
						...current,
						busy: false,
						error: toApiError(error)
					});
				}
			};
			const submitReset = async () => {
				if (workspaceId === null || resetDialog === null || resetDialog.busy) return;
				setResetDialog({
					...resetDialog,
					busy: true,
					error: null
				});
				try {
					const action = {
						kind: "reset",
						workspaceId,
						hash: resetDialog.target,
						mode: resetDialog.mode
					};
					const confirmation = await runtime.confirm(action);
					await runtime.action(action, confirmation.token);
					setResetDialog(null);
					refresh();
				} catch (error) {
					setResetDialog((current) => current === null ? null : {
						...current,
						busy: false,
						error: toApiError(error)
					});
				}
			};
			const submitTag = async () => {
				if (workspaceId === null || tagDialog === null || tagDialog.busy) return;
				const name = tagDialog.value.trim();
				if (name === "") return;
				setTagDialog({
					...tagDialog,
					busy: true,
					error: null
				});
				try {
					await runtime.action({
						kind: "tagCreate",
						workspaceId,
						name,
						hash: tagDialog.target
					});
					setTagDialog(null);
					refresh();
				} catch (error) {
					setTagDialog((current) => current === null ? null : {
						...current,
						busy: false,
						error: toApiError(error)
					});
				}
			};
			const submitTagDelete = async () => {
				if (workspaceId === null || tagDeleteDialog === null || tagDeleteDialog.busy) return;
				setTagDeleteDialog({
					...tagDeleteDialog,
					busy: true,
					error: null
				});
				try {
					const action = {
						kind: "tagDelete",
						workspaceId,
						name: tagDeleteDialog.name
					};
					const confirmation = await runtime.confirm(action);
					await runtime.action(action, confirmation.token);
					setTagDeleteDialog(null);
					refresh();
				} catch (error) {
					setTagDeleteDialog((current) => current === null ? null : {
						...current,
						busy: false,
						error: toApiError(error)
					});
				}
			};
			const submitForcePush = async () => {
				if (workspaceId === null || forcePushDialog === null || forcePushDialog.busy) return;
				setForcePushDialog({
					...forcePushDialog,
					busy: true,
					error: null
				});
				try {
					const remote = snapshot?.remotes[0]?.name;
					const action = {
						kind: "push",
						workspaceId,
						branch: forcePushDialog.branch,
						forceWithLease: true,
						...remote === void 0 ? {} : { remote }
					};
					const confirmation = await runtime.confirm(action);
					setForcePushDialog(null);
					await runJob(action, confirmation.token);
				} catch (error) {
					setForcePushDialog((current) => current === null ? null : {
						...current,
						busy: false,
						error: toApiError(error)
					});
				}
			};
			const graph = react.useMemo(() => computeGraph(commits), [commits]);
			const banner = [
				snapshotError,
				logError,
				detailError,
				diffError,
				actionError
			].filter((error) => error !== null)[0] ?? null;
			const notRepo = snapshotError?.code === "not-a-repository";
			const commitOpen = prefs.commitOpen === null ? true : prefs.commitOpen;
			const diffHint = target !== null && target.kind === "change" && target.group === "untracked" ? "未跟踪文件没有差异可显示" : void 0;
			const actions = {
				refresh,
				retry: () => {
					setSnapshotError(null);
					setLogError(null);
					setDetailError(null);
					setDiffError(null);
					setActionError(null);
					refresh();
				},
				fetchAll,
				updateBranch,
				push,
				cancelJob,
				search: (value) => setQueryInput(value),
				clearBranch: () => setBranchFilter(null),
				selectBranch: (ref) => setBranchFilter(ref),
				loadMore: () => {
					if (workspaceId === null || logLoadingMore) return;
					const controller = new AbortController();
					setLogLoadingMore(true);
					runtime.log({
						workspaceId,
						limit: 50,
						skip: commits.length,
						...branchFilter === null ? {} : { ref: branchFilter },
						...query === "" ? {} : { query }
					}, controller.signal).then((page) => {
						setCommits((previous) => [...previous, ...page.commits]);
						setLogHasMore(page.hasMore);
					}).catch((error) => {
						if (!isAbortError$2(error)) setLogError(toApiError(error));
					}).finally(() => setLogLoadingMore(false));
				},
				selectCommit: (oid) => setSelectedOid(oid),
				selectChange: (entry) => setTarget({
					kind: "change",
					path: entry.path,
					group: entry.group
				}),
				selectCommitFile: (path) => {
					if (detail === null) return;
					setTarget({
						kind: "commit",
						hash: detail.oid,
						path
					});
				},
				openCommitFile: (oid, path) => {
					setTarget({
						kind: "commit",
						hash: oid,
						path
					});
				},
				openCommitRange: (from, to, path) => {
					setTarget({
						kind: "commitRange",
						hash: to,
						from,
						path
					});
				},
				continueOperation,
				abortOperation,
				checkoutBranch: (ref) => {
					if (workspaceId === null) return;
					runSimple({
						kind: "checkout",
						workspaceId,
						ref
					});
				},
				openCreateBranch: (start) => openBranchDialog({
					kind: "create",
					...start === void 0 ? {} : { start }
				}, ""),
				openRenameBranch: (name) => openBranchDialog({
					kind: "rename",
					branch: name
				}, name),
				openDeleteBranch: (name) => openBranchDialog({
					kind: "delete",
					branch: name
				}, ""),
				mergeBranch: (ref) => {
					if (workspaceId === null) return;
					runSimple({
						kind: "merge",
						workspaceId,
						ref
					});
				},
				rebaseBranch: (ref) => {
					if (workspaceId === null) return;
					runSimple({
						kind: "rebase",
						workspaceId,
						onto: ref
					});
				},
				deleteTag: (name) => setTagDeleteDialog({
					name,
					busy: false,
					error: null
				}),
				openForcePush: (name) => setForcePushDialog({
					branch: name,
					busy: false,
					error: null
				}),
				cherryPick: (oid) => {
					if (workspaceId === null) return;
					runSimple({
						kind: "cherryPick",
						workspaceId,
						hash: oid
					});
				},
				revert: (oid) => {
					if (workspaceId === null) return;
					runSimple({
						kind: "revert",
						workspaceId,
						hash: oid
					});
				},
				openReset: (oid) => setResetDialog({
					target: oid,
					mode: "mixed",
					busy: false,
					error: null
				}),
				openTagCreate: (oid) => setTagDialog({
					target: oid,
					value: "",
					busy: false,
					error: null
				}),
				changesChanged: refresh,
				toggleCommitPanel: () => updatePrefs({ commitOpen: !commitOpen }),
				setCommitWidth: (next) => updatePrefs({ commitWidth: Math.min(Math.max(280, Math.round(next)), 520) }),
				setLogTreeWidth: (next) => updatePrefs({ logTreeWidth: Math.min(Math.max(180, Math.round(next)), 420) }),
				setLogDetailWidth: (next) => updatePrefs({ logDetailWidth: Math.min(Math.max(240, Math.round(next)), 560) }),
				setLogHeight: (next) => updatePrefs({ logHeight: Math.max(140, Math.round(next)) }),
				cycleDiffMode: () => {
					const resolved = resolveDiffMode(prefs.diffMode, width);
					updatePrefs({ diffMode: resolved === "side" ? "unified" : "side" });
				},
				setBranchValue: (value) => setBranchDialog((current) => current === null ? null : {
					...current,
					value
				}),
				setBranchForce: (force) => setBranchDialog((current) => current === null ? null : {
					...current,
					force
				}),
				cancelBranchDialog: () => setBranchDialog((current) => current === null || current.busy ? current : null),
				confirmBranchDialog: () => {
					submitBranchDialog();
				},
				setResetMode: (mode) => setResetDialog((current) => current === null ? null : {
					...current,
					mode
				}),
				cancelResetDialog: () => setResetDialog((current) => current === null || current.busy ? current : null),
				confirmResetDialog: () => {
					submitReset();
				},
				setTagValue: (value) => setTagDialog((current) => current === null ? null : {
					...current,
					value
				}),
				cancelTagDialog: () => setTagDialog((current) => current === null || current.busy ? current : null),
				confirmTagDialog: () => {
					submitTag();
				},
				cancelTagDeleteDialog: () => setTagDeleteDialog((current) => current === null || current.busy ? current : null),
				confirmTagDeleteDialog: () => {
					submitTagDelete();
				},
				cancelForcePushDialog: () => setForcePushDialog((current) => current === null || current.busy ? current : null),
				confirmForcePushDialog: () => {
					submitForcePush();
				}
			};
			return {
				runtime,
				workspaceId,
				snapshot,
				snapshotLoading,
				banner,
				notRepo,
				head: snapshot?.head ?? null,
				branches: snapshot?.branches ?? [],
				commits,
				graph,
				logLoading,
				logHasMore,
				branchFilter,
				queryInput,
				selectedOid,
				detail,
				detailLoading,
				target,
				diff,
				diffLoading,
				diffHint,
				diffMode: resolveDiffMode(prefs.diffMode, width),
				commitOpen,
				commitWidth: Math.min(Math.max(280, prefs.commitWidth), Math.max(280, width - 320)),
				logTreeWidth: prefs.logTreeWidth,
				logDetailWidth: prefs.logDetailWidth,
				logHeight: prefs.logHeight,
				job,
				jobBusy,
				branchDialog,
				resetDialog,
				tagDialog,
				tagDeleteDialog,
				forcePushDialog,
				actions
			};
		}
		/** Job label used by the status bar. */
		function jobStatusLabel(view) {
			if (view.status === "running") return "进行中";
			if (view.status === "done") return "完成";
			if (view.status === "cancelled") return "已取消";
			return "失败";
		}
		// src/git-workspace/window/rightbar/layout.ts
		/**
		* Layout of the Git right-column page: toolbar, commit panel + diff above, the
		* log (branch tree / commit list / commit details) below, and a status bar.
		*
		* Presentational only: every fetch, selection and dialog decision lives in
		* {@link useGitRightbarModel}, so this file can be rendered from fixtures at
		* either breakpoint.
		*
		* @module dsh-session-map/git-workspace/window/rightbar/layout
		*/
		/** The HEAD placeholder used before the first snapshot lands. */
		const EMPTY_HEAD = {
			oid: null,
			branch: null,
			detached: false,
			unborn: false,
			upstream: null,
			operation: "none"
		};
		/** Width below which the branch tree gives its space to the commit list. */
		const BRANCHES_MIN_WIDTH = 520;
		/** Width at which the commit-details column fits beside the list. */
		const DETAILS_MIN_WIDTH = 800;
		/**
		* 提交面板与差异并排的最小宽度（提交面板 280 + 分隔 6 + 差异 330）。比这窄时提交面板改成覆盖同款抽屉，差异占满整行。
		*/
		const COMMIT_SIDE_MIN_WIDTH = 620;
		/** Copy text without surfacing a failure. */
		function copy(text) {
			if (typeof navigator === "undefined" || navigator.clipboard === void 0) return;
			navigator.clipboard.writeText(text).catch(() => void 0);
		}
		/** One toolbar/footer icon button. */
		function iconButton(key, title, glyph, onClick, options) {
			return react.createElement("button", {
				key,
				className: "dgw-iconBtn" + (options?.active === true ? " dgw-iconBtn--active" : ""),
				type: "button",
				title,
				"aria-label": title,
				onClick,
				disabled: options?.disabled === true
			}, glyph);
		}
		/**
		* One labelled toolbar button: the glyph plus a short word, with the longer
		* explanation in the native tooltip. The right-column page's header used to be a
		* row of anonymous glyphs, which is hard to read without hovering each one.
		*/
		function toolButton(key, label, detail, glyph, onClick, options) {
			return react.createElement("button", {
				key,
				className: "dgw-rb__tool" + (options?.active === true ? " dgw-rb__tool--active" : ""),
				type: "button",
				title: detail,
				"aria-label": detail,
				onClick,
				disabled: options?.disabled === true
			}, glyph, react.createElement("span", { className: "dgw-rb__toolText" }, label));
		}
		/**
		* One text-only action, for controls whose label is clearer than a glyph on its
		* own: the commit-detail drawer's open and close buttons.
		*/
		function textButton(key, label, detail, onClick, options) {
			return react.createElement("button", {
				key,
				className: "dgw-rb__textBtn" + (options?.active === true ? " dgw-rb__textBtn--active" : ""),
				type: "button",
				title: detail,
				onClick
			}, label);
		}
		/** Browser-local key for the detail column's message height. */
		const DETAIL_MESSAGE_KEY = "dsh.git-window.detailMessageHeight";
		const DETAIL_MESSAGE_MIN = 120;
		const DETAIL_MESSAGE_MAX = 600;
		const DETAIL_MESSAGE_DEFAULT = 220;
		/** Clamp the message pane height. */
		function clampMessageHeight(value) {
			return Math.min(Math.max(DETAIL_MESSAGE_MIN, Math.round(value)), DETAIL_MESSAGE_MAX);
		}
		/** Read the saved message height; a missing or denied store answers the default. */
		function readMessageHeight() {
			if (typeof localStorage === "undefined") return DETAIL_MESSAGE_DEFAULT;
			try {
				const raw = localStorage.getItem(DETAIL_MESSAGE_KEY);
				if (raw === null) return DETAIL_MESSAGE_DEFAULT;
				const value = Number(raw);
				return Number.isFinite(value) ? clampMessageHeight(value) : DETAIL_MESSAGE_DEFAULT;
			} catch {
				return DETAIL_MESSAGE_DEFAULT;
			}
		}
		/** Persist the message pane height. */
		function writeMessageHeight(value) {
			if (typeof localStorage === "undefined") return;
			try {
				localStorage.setItem(DETAIL_MESSAGE_KEY, String(value));
			} catch {}
		}
		/** Render the commit-detail column (file list above, message below). */
		function DetailsColumn(props) {
			const { model } = props;
			const [messageHeight, setMessageHeight] = react.useState(() => readMessageHeight());
			const messageHeightRef = react.useRef(messageHeight);
			messageHeightRef.current = messageHeight;
			const drag = react.useRef(null);
			react.useEffect(() => {
				const move = (event) => {
					const active = drag.current;
					if (active === null) return;
					setMessageHeight(clampMessageHeight(active.base + (active.start - event.clientY)));
				};
				const up = () => {
					if (drag.current === null) return;
					drag.current = null;
					document.body.style.userSelect = "";
					writeMessageHeight(messageHeightRef.current);
				};
				window.addEventListener("pointermove", move);
				window.addEventListener("pointerup", up);
				return () => {
					window.removeEventListener("pointermove", move);
					window.removeEventListener("pointerup", up);
					document.body.style.userSelect = "";
				};
			}, []);
			const startDrag = (event) => {
				event.preventDefault();
				document.body.style.userSelect = "none";
				drag.current = {
					start: event.clientY,
					base: messageHeight
				};
			};
			if (model.detail === null) return react.createElement("div", { className: "dgw-rb__empty" }, react.createElement("div", { className: "dgw-rb__emptyBox" }, react.createElement("div", null, model.detailLoading ? "正在加载提交详情…" : "选择一个提交查看详情")));
			const detail = model.detail;
			const selectedCommitFile = model.target !== null && (model.target.kind === "commit" || model.target.kind === "commitRange") ? model.target.path : null;
			const multi = (props.selectedCount ?? 1) > 1 && props.mergedFiles !== void 0;
			const files = multi ? props.mergedFiles : detail.files;
			return react.createElement("div", { className: "dgw-rb__details" }, react.createElement("div", { className: "dgw-rb__detailsHead" }, multi ? react.createElement("span", { className: "dgw-hash" }, `${props.selectedCount ?? 0} 个提交`) : react.createElement(react.Fragment, null, react.createElement("span", { className: "dgw-hash" }, detail.shortOid), react.createElement("button", {
				className: "dgw-iconBtn",
				type: "button",
				title: "复制完整哈希",
				onClick: () => copy(detail.oid)
			}, react.createElement(CopyIcon, { size: 13 }))), react.createElement("span", { className: "dgw-spacer" }), react.createElement("span", { className: "dgw-meta" }, `${files.length} 个文件`)), react.createElement("div", { className: "dgw-rb__detailsBody" }, react.createElement("div", { className: "dgw-rb__detailsFiles" }, react.createElement(CommitFiles, {
				files,
				selectedFile: selectedCommitFile,
				onSelectFile: props.onSelectFile ?? model.actions.selectCommitFile
			})), multi ? null : react.createElement(react.Fragment, null, react.createElement("div", {
				className: "dgw-rb__detailsSplit",
				role: "separator",
				"aria-orientation": "horizontal",
				title: "拖动调整提交信息高度",
				onPointerDown: startDrag
			}), react.createElement("div", {
				className: "dgw-rb__detailsMessage",
				style: {
					height: messageHeight,
					flexBasis: messageHeight
				}
			}, react.createElement("div", { className: "dgw-sectionTitle" }, "提交信息"), react.createElement(CommitMeta, { detail })))), multi ? null : selectedCommitFile === null || model.diffLoading ? react.createElement("div", { className: "dgw-rb__detailsDiff" }, react.createElement("div", { className: "dgw-rb__detailsHint" }, selectedCommitFile === null ? "选择一个文件查看差异" : "正在读取差异…")) : null);
		}
		/** Render the page. */
		function GitRightbarLayout(props) {
			const { model } = props;
			const { width, height } = props.size;
			const commitOpen = model.commitOpen;
			const commitWidth = Math.min(model.commitWidth, Math.max(280, width - 320));
			const logHeight = Math.min(model.logHeight, Math.max(160, height - 220));
			const showBranches = width >= BRANCHES_MIN_WIDTH;
			const showDetails = width >= DETAILS_MIN_WIDTH;
			/** 提交面板挤在差异左边时会窄到只剩一行字：窄了改成抽屉。 */
			const commitAside = width >= COMMIT_SIDE_MIN_WIDTH;
			const worktreeRoot = model.snapshot?.repo.isWorktree === true ? model.snapshot.repo.root : void 0;
			const [drag, setDrag] = react.useState(null);
			const [dragValue, setDragValue] = react.useState(null);
			const [drawerOpen, setDrawerOpen] = react.useState(false);
			const [updateDialog, setUpdateDialog] = react.useState(null);
			const [pushOpen, setPushOpen] = react.useState(false);
			const [pushPreview, setPushPreview] = react.useState(null);
			const [pushPreviewLoading, setPushPreviewLoading] = react.useState(false);
			const [pushPreviewError, setPushPreviewError] = react.useState(null);
			const [pushForce, setPushForce] = react.useState(false);
			const [selectedOids, setSelectedOids] = react.useState([]);
			const [mergedFiles, setMergedFiles] = react.useState(null);
			const [multiDetails, setMultiDetails] = react.useState(null);
			react.useEffect(() => {
				if (model.workspaceId === null || selectedOids.length <= 1) {
					setMergedFiles(null);
					setMultiDetails(null);
					return;
				}
				let cancelled = false;
				Promise.all(selectedOids.map(async (oid) => {
					try {
						return {
							oid,
							detail: (await model.runtime.commit(model.workspaceId, oid)).commit
						};
					} catch {
						return {
							oid,
							detail: null
						};
					}
				})).then((entries) => {
					if (cancelled) return;
					const map = /* @__PURE__ */ new Map();
					for (const entry of entries) if (entry.detail !== null) map.set(entry.oid, entry.detail);
					setMultiDetails(map);
					setMergedFiles(mergeCommitFiles([...map.values()].map((detail) => detail.files)));
				});
				return () => {
					cancelled = true;
				};
			}, [
				selectedOids,
				model.workspaceId,
				model.runtime
			]);
			/** Open a merged-view file in the selected commit that contains it. */
			const selectDetailFile = (path) => {
				if (selectedOids.length > 1) {
					const candidates = model.commits.filter((row) => selectedOids.includes(row.oid) && multiDetails?.get(row.oid)?.files.some((file) => file.path === path) === true);
					if (candidates.length > 0) {
						const latest = candidates[0];
						const earliest = candidates[candidates.length - 1];
						const firstParent = multiDetails?.get(earliest.oid)?.parents[0] ?? "4b825dc642cb6eb9a060e54bf8d69288fbee4904";
						model.actions.openCommitRange(firstParent, latest.oid, path);
						return;
					}
				}
				const target = model.selectedOid;
				if (target === null) return;
				model.actions.selectCommit(target);
				model.actions.openCommitFile(target, path);
			};
			const openPushPreview = async () => {
				if (model.workspaceId === null) return;
				setPushOpen(true);
				setPushPreviewLoading(true);
				setPushPreview(null);
				setPushPreviewError(null);
				setPushForce(false);
				try {
					const result = await model.runtime.pushPreview(model.workspaceId);
					setPushPreview(result.preview);
				} catch (error) {
					setPushPreviewError(error instanceof Error ? error.message : String(error));
				} finally {
					setPushPreviewLoading(false);
				}
			};
			const upstreamRef = model.head?.upstream?.ref ?? null;
			const upstreamOid = upstreamRef === null ? null : model.branches.find((branch) => branch.type === "remote" && (branch.ref === upstreamRef || branch.name === upstreamRef || upstreamRef.endsWith("/" + branch.name)))?.oid ?? null;
			const openUpdate = () => {
				setUpdateDialog({ mode: readUpdateMode() });
			};
			const confirmUpdate = () => {
				if (updateDialog === null) return;
				const mode = updateDialog.mode;
				writeUpdateMode(mode);
				setUpdateDialog(null);
				model.actions.updateBranch(mode);
			};
			react.useEffect(() => {
				if (drag === null) return void 0;
				const move = (event) => {
					const delta = drag.kind === "log" ? drag.start - event.clientY : drag.kind === "logDetail" ? drag.start - event.clientX : event.clientX - drag.start;
					setDragValue(drag.base + delta);
				};
				const up = () => {
					const value = dragValue;
					if (value !== null) {
						if (drag.kind === "log") model.actions.setLogHeight(value);
						else if (drag.kind === "commit") model.actions.setCommitWidth(value);
						else if (drag.kind === "logTree") model.actions.setLogTreeWidth(value);
						else model.actions.setLogDetailWidth(value);
					}
					setDrag(null);
					setDragValue(null);
				};
				window.addEventListener("pointermove", move);
				window.addEventListener("pointerup", up);
				return () => {
					window.removeEventListener("pointermove", move);
					window.removeEventListener("pointerup", up);
				};
			}, [
				drag,
				dragValue,
				model.actions
			]);
			const effectiveCommitWidth = drag !== null && drag.kind === "commit" && dragValue !== null ? dragValue : commitWidth;
			const effectiveLogHeight = drag !== null && drag.kind === "log" && dragValue !== null ? Math.min(dragValue, Math.max(160, height - 220)) : logHeight;
			const logTreeWidth = drag !== null && drag.kind === "logTree" && dragValue !== null ? Math.min(Math.max(180, dragValue), 420) : model.logTreeWidth;
			const logDetailWidth = drag !== null && drag.kind === "logDetail" && dragValue !== null ? Math.min(Math.max(240, dragValue), 560) : model.logDetailWidth;
			const head = model.head ?? EMPTY_HEAD;
			const counts = model.snapshot?.counts;
			const ahead = head.upstream?.ahead ?? 0;
			const behind = head.upstream?.behind ?? 0;
			const compactToolbar = width < 700;
			const stats = diffStats(model.diff);
			const targetFile = model.target?.path ?? null;
			const targetLabel = model.target === null ? null : model.target.kind === "commit" ? "提交 " + model.target.hash.slice(0, 7) : model.target.kind === "commitRange" ? `提交范围 ${model.target.from.slice(0, 7)}..${model.target.hash.slice(0, 7)}` : model.target.group === "staged" ? "暂存区" : model.target.group === "untracked" ? "未跟踪" : "工作区";
			const diffHeader = react.createElement("div", { className: "dgw-rb__diffHead" }, react.createElement("span", {
				className: "dgw-rb__diffTitle",
				title: targetFile ?? ""
			}, targetFile === null ? "仓库差异" : "仓库差异: " + (targetFile.split("/").pop() ?? targetFile)), targetFile === null ? null : react.createElement("span", { className: "dgw-rb__diffDir" }, targetFile.slice(0, targetFile.length - (targetFile.split("/").pop() ?? "").length)), targetLabel === null ? null : react.createElement("span", { className: "dgw-rb__chip" }, targetLabel), react.createElement("span", { className: "dgw-spacer" }), model.diff === null ? null : react.createElement("span", { className: "dgw-rb__chip" }, "+" + stats.adds + " −" + stats.dels), iconButton("mode", model.diffMode === "side" ? "切换为统一视图" : "切换为并排视图", model.diffMode === "side" ? react.createElement(UnifiedIcon, { size: 13 }) : react.createElement(SideBySideIcon, { size: 13 }), model.actions.cycleDiffMode));
			const toolbar = react.createElement("div", { className: "dgw-rb__top" + (compactToolbar ? " dgw-rb__top--compact" : "") }, react.createElement("span", { className: "dgw-brand" }, react.createElement(GitPanelIcon, {
				size: 16,
				active: true
			}), react.createElement("span", null, "Git")), head.branch === null ? null : react.createElement("span", { className: "dgw-rb__chip" }, head.branch), props.workspaceLabel === "" ? null : react.createElement("span", {
				className: "dgw-rb__repo",
				title: props.workspaceLabel
			}, props.workspaceLabel), worktreeRoot === void 0 ? null : react.createElement(WorktreeBadge, {
				root: worktreeRoot,
				className: "dgw-rb__chip dgw-rb__chip--worktree"
			}), ahead === 0 && behind === 0 ? null : react.createElement("span", { className: "dgw-rb__chip" }, "↑" + ahead + " ↓" + behind), counts === void 0 ? null : react.createElement("span", { className: "dgw-rb__chip" }, `${counts.staged} 已暂存 / ${counts.unstaged + counts.untracked + counts.conflicted} 未暂存`), react.createElement("span", { className: "dgw-spacer" }), toolButton("panels", commitOpen ? "收起变更" : "变更", commitOpen ? "收起左侧提交面板：提交信息、暂存区与差异预览" : "展开左侧提交面板：提交信息、暂存区与差异预览", react.createElement(PanelLeftIcon, { size: 14 }), model.actions.toggleCommitPanel, { active: commitOpen }), toolButton("refresh", "刷新", "重新读取工作区状态、分支和提交列表（只读，不联网）", react.createElement(RefreshIcon, { size: 14 }), model.actions.retry, { disabled: model.workspaceId === null || model.snapshotLoading }), toolButton("fetch", "下载远端状态", "下载远端状态：获取所有远端的最新引用（fetch --all --prune）；只更新远端跟踪分支，不修改工作区或本地分支", react.createElement(FetchIcon, { size: 14 }), model.actions.fetchAll, { disabled: model.workspaceId === null || model.jobBusy }), toolButton("update", "更新当前分支", "更新当前分支：先下载远端状态，再按弹窗选择合并或变基；有未提交更改时会被拒绝", react.createElement(RefreshIcon, { size: 14 }), openUpdate, { disabled: model.workspaceId === null || model.jobBusy }), toolButton("push", "推送", "推送当前分支到远端；会先预览待推送提交与文件", react.createElement(PushIcon, { size: 14 }), () => {
				openPushPreview();
			}, { disabled: model.workspaceId === null || model.jobBusy || model.snapshot === null }));
			const statusBar = react.createElement("div", { className: "dgw-rb__status" }, react.createElement("span", null, model.snapshot?.repo.root ?? ""), head.operation !== "none" ? react.createElement(react.Fragment, null, react.createElement("span", null, `正在${head.operation}…`), react.createElement("button", {
				className: "dgw-retry",
				type: "button",
				onClick: model.actions.continueOperation
			}, "继续"), react.createElement("button", {
				className: "dgw-retry",
				type: "button",
				onClick: model.actions.abortOperation
			}, "中止操作")) : null, model.job === null ? null : react.createElement("span", null, `作业 ${model.job.kind}：${jobStatusLabel(model.job)}` + (model.job.status === "running" && model.job.lines.length > 0 ? "  " + (model.job.lines[model.job.lines.length - 1] ?? "") : "")), model.job !== null && model.job.status === "running" ? react.createElement("button", {
				className: "dgw-retry",
				type: "button",
				onClick: model.actions.cancelJob
			}, "取消") : null, react.createElement("span", { className: "dgw-spacer" }), model.snapshot === null ? null : react.createElement("span", null, `${head.branch ?? (head.detached ? "HEAD 已分离" : "HEAD")} · 更新于 ${formatWhen(new Date(model.snapshot.takenAt).toISOString())}`), react.createElement("span", null, model.diffMode === "side" ? "并排" : "统一"));
			const logHead = react.createElement("div", { className: "dgw-rb__logHead" }, react.createElement("span", { className: "dgw-log-title" }, "Git 日志"), react.createElement("span", { className: "dgw-meta" }, `${model.commits.length} 个提交`), react.createElement("span", { className: "dgw-spacer" }), showDetails ? null : textButton("detail", "提交详情", "打开或收起提交详情", () => setDrawerOpen((open) => !open), { active: drawerOpen }), react.createElement("span", { className: "dgw-meta" }, model.branchFilter === null ? "" : model.branchFilter));
			const logBody = react.createElement("div", { className: "dgw-rb__logBody" }, showBranches ? react.createElement("div", {
				className: "dgw-rb__logTree",
				style: {
					width: logTreeWidth,
					flexBasis: logTreeWidth
				}
			}, react.createElement(BranchTree, {
				head,
				branches: model.branches,
				selectedRef: model.branchFilter,
				onSelect: model.actions.selectBranch,
				onCheckout: model.actions.checkoutBranch,
				onCreateBranch: model.actions.openCreateBranch,
				onRenameBranch: model.actions.openRenameBranch,
				onDeleteBranch: model.actions.openDeleteBranch,
				onMergeBranch: model.actions.mergeBranch,
				onRebaseBranch: model.actions.rebaseBranch,
				onDeleteTag: model.actions.deleteTag,
				onForcePush: model.actions.openForcePush
			})) : null, showBranches ? react.createElement("div", {
				className: "dgw-rb__vsplit",
				title: "拖动调整分支树宽度",
				onPointerDown: (event) => {
					event.preventDefault();
					setDrag({
						kind: "logTree",
						start: event.clientX,
						base: logTreeWidth
					});
				}
			}) : null, react.createElement(LogList, {
				commits: model.commits,
				graph: model.graph,
				selectedOid: model.selectedOid,
				onSelectionChange: setSelectedOids,
				branchLabel: model.branchFilter,
				query: model.queryInput,
				loading: model.logLoading,
				hasMore: model.logHasMore,
				onSelect: (oid) => {
					model.actions.selectCommit(oid);
					if (!showDetails) setDrawerOpen(true);
				},
				onQueryChange: model.actions.search,
				onClearBranch: model.actions.clearBranch,
				onLoadMore: model.actions.loadMore,
				onCherryPick: model.actions.cherryPick,
				onRevert: model.actions.revert,
				onReset: model.actions.openReset,
				onTagCreate: model.actions.openTagCreate
			}), showDetails ? react.createElement("div", {
				className: "dgw-rb__vsplit",
				title: "拖动调整提交详情宽度",
				onPointerDown: (event) => {
					event.preventDefault();
					setDrag({
						kind: "logDetail",
						start: event.clientX,
						base: logDetailWidth
					});
				}
			}) : null, showDetails ? react.createElement("div", {
				className: "dgw-rb__logDetails",
				style: {
					width: logDetailWidth,
					flexBasis: logDetailWidth
				}
			}, react.createElement(DetailsColumn, {
				model,
				onSelectFile: selectDetailFile,
				...mergedFiles === null ? {} : {
					mergedFiles,
					selectedCount: selectedOids.length
				}
			})) : null, !showDetails && drawerOpen ? react.createElement("div", { className: "dgw-rb__drawer" }, react.createElement("div", { className: "dgw-rb__drawerHead" }, react.createElement("span", { className: "dgw-log-title" }, "提交详情"), react.createElement("span", { className: "dgw-spacer" }), textButton("drawer-close", "关闭详情", "关闭提交详情", () => setDrawerOpen(false))), react.createElement(DetailsColumn, {
				model,
				onSelectFile: selectDetailFile,
				...mergedFiles === null ? {} : {
					mergedFiles,
					selectedCount: selectedOids.length
				}
			})) : null);
			let body;
			if (model.workspaceId === null) body = react.createElement("div", { className: "dgw-rb__empty" }, react.createElement("div", { className: "dgw-rb__emptyBox" }, "当前会话没有关联工作区"));
			else if (model.notRepo) body = react.createElement(NoRepo, { onRetry: model.actions.retry });
			else if (model.snapshot === null) body = react.createElement("div", { className: "dgw-rb__empty" }, react.createElement("div", { className: "dgw-rb__emptyBox" }, react.createElement("div", null, model.snapshotLoading ? "正在读取仓库状态…" : "还没有仓库状态"), react.createElement("button", {
				className: "dgw-retry",
				type: "button",
				onClick: model.actions.retry
			}, "重试")));
			else {
				const commitPane = model.snapshot === null ? null : react.createElement(CommitPane, {
					runtime: model.runtime,
					workspaceId: model.workspaceId ?? "",
					snapshot: model.snapshot,
					onChanged: model.actions.changesChanged,
					groupByDirectory: true,
					collapsibleSections: true,
					selectedKey: model.target !== null && model.target.kind === "change" ? `${model.target.group}:${model.target.path}` : null,
					onSelect: model.actions.selectChange
				});
				body = react.createElement(react.Fragment, null, react.createElement("div", { className: "dgw-rb__main" }, commitOpen && commitAside ? react.createElement("div", {
					className: "dgw-rb__commitCol",
					style: { width: effectiveCommitWidth + "px" }
				}, commitPane) : null, commitOpen && commitAside ? react.createElement("div", {
					className: "dgw-rb__vsplit",
					title: "拖动调整提交面板宽度",
					onPointerDown: (event) => {
						event.preventDefault();
						setDrag({
							kind: "commit",
							start: event.clientX,
							base: effectiveCommitWidth
						});
					}
				}) : null, react.createElement("div", { className: "dgw-rb__diff" }, diffHeader, react.createElement("div", { className: "dgw-rb__diffScroll" }, react.createElement(DiffView, {
					diff: model.diff,
					file: targetFile,
					loading: model.diffLoading,
					mode: model.diffMode,
					...model.diffHint === void 0 ? {} : { hint: model.diffHint }
				}))), commitOpen && !commitAside ? react.createElement("div", { className: "dgw-rb__drawer" }, react.createElement("div", { className: "dgw-rb__drawerHead" }, react.createElement("span", { className: "dgw-log-title" }, "变更"), react.createElement("span", { className: "dgw-spacer" }), textButton("commit-close", "收起", "收起提交面板", model.actions.toggleCommitPanel)), react.createElement("div", { className: "dgw-rb__commitDrawerBody" }, commitPane)) : null), react.createElement("div", {
					className: "dgw-rb__splitter",
					title: "拖动调整日志区高度",
					onPointerDown: (event) => {
						event.preventDefault();
						setDrag({
							kind: "log",
							start: event.clientY,
							base: effectiveLogHeight
						});
					}
				}), react.createElement("div", {
					className: "dgw-rb__log",
					style: { height: effectiveLogHeight + "px" }
				}, logHead, logBody));
			}
			return react.createElement("div", {
				className: "dgw dgw-rb",
				"data-compact": compactToolbar ? "true" : "false",
				"data-commit": commitAside ? "aside" : "drawer"
			}, react.createElement("style", null, CSS + RIGHTBAR_CSS), toolbar, react.createElement(ErrorBanner, {
				error: model.banner,
				onRetry: model.actions.retry
			}), body, statusBar, model.branchDialog === null ? null : react.createElement(BranchDialog, {
				prompt: model.branchDialog.prompt,
				value: model.branchDialog.value,
				force: model.branchDialog.force,
				busy: model.branchDialog.busy,
				error: model.branchDialog.error,
				onValue: model.actions.setBranchValue,
				onForce: model.actions.setBranchForce,
				onCancel: model.actions.cancelBranchDialog,
				onConfirm: model.actions.confirmBranchDialog
			}), model.resetDialog === null ? null : react.createElement(ResetDialog, {
				hash: model.resetDialog.target,
				mode: model.resetDialog.mode,
				busy: model.resetDialog.busy,
				error: model.resetDialog.error,
				onMode: model.actions.setResetMode,
				onCancel: model.actions.cancelResetDialog,
				onConfirm: model.actions.confirmResetDialog
			}), model.tagDialog === null ? null : react.createElement(TagDialog, {
				hash: model.tagDialog.target,
				value: model.tagDialog.value,
				busy: model.tagDialog.busy,
				error: model.tagDialog.error,
				onValue: model.actions.setTagValue,
				onCancel: model.actions.cancelTagDialog,
				onConfirm: model.actions.confirmTagDialog
			}), model.tagDeleteDialog === null ? null : react.createElement(TagDeleteDialog, {
				name: model.tagDeleteDialog.name,
				busy: model.tagDeleteDialog.busy,
				error: model.tagDeleteDialog.error,
				onCancel: model.actions.cancelTagDeleteDialog,
				onConfirm: model.actions.confirmTagDeleteDialog
			}), model.forcePushDialog === null ? null : react.createElement(ForcePushDialog, {
				branch: model.forcePushDialog.branch,
				busy: model.forcePushDialog.busy,
				error: model.forcePushDialog.error,
				onCancel: model.actions.cancelForcePushDialog,
				onConfirm: model.actions.confirmForcePushDialog
			}), updateDialog === null ? null : react.createElement(UpdateDialog, {
				mode: updateDialog.mode,
				busy: model.jobBusy,
				canReset: upstreamOid !== null,
				onMode: (mode) => setUpdateDialog({ mode }),
				onReset: () => {
					if (upstreamOid === null) return;
					setUpdateDialog(null);
					model.actions.openReset(upstreamOid);
				},
				onCancel: () => setUpdateDialog(null),
				onConfirm: confirmUpdate
			}), pushOpen ? react.createElement(PushDialog, {
				branch: model.head?.branch ?? "",
				remote: model.snapshot?.remotes[0]?.name ?? null,
				upstream: model.head?.upstream?.ref ?? null,
				preview: pushPreview,
				loading: pushPreviewLoading,
				error: pushPreviewError,
				busy: model.jobBusy,
				canForce: model.head?.upstream != null,
				force: pushForce,
				onForce: setPushForce,
				loadCommit: async (oid) => {
					if (model.workspaceId === null) throw new Error("no workspace");
					return (await model.runtime.commit(model.workspaceId, oid)).commit;
				},
				onPush: () => {
					setPushOpen(false);
					model.actions.push(pushForce);
				},
				onCancel: () => {
					if (!model.jobBusy) setPushOpen(false);
				}
			}) : null);
		}
		// src/git-workspace/window/rightbar/page.ts
		/**
		* The Git right-column page: resolves the Session's workspace, measures the
		* pane, keeps the per-Session preferences, and mounts the presentational
		* layout over the page state machine.
		*
		* The page is Session-scoped: DSH dispatches `sidebar.right.pane.tab` bodies
		* with the Session id they render for, so the workspace comes from that
		* Session's own workspace row — no workspace picker and no cross-Session
		* leakage.
		*
		* @module dsh-session-map/git-workspace/window/rightbar/page
		*/
		/**
		* Resolve the Session's workspace row.
		*
		* A Session belongs to exactly one Workspace (`items[].sessionIds`), which is
		* what the main panel already uses to pick its default. The first row is the
		* fallback for a Session the list does not know (for example a just-forked
		* Session whose row has not landed yet); a page with no row at all renders its
		* empty state.
		*/
		function resolveWorkspace(items, sessionId) {
			const chosen = items.find((item) => item.sessionIds.includes(sessionId)) ?? items[0];
			if (chosen === void 0) return {
				workspaceId: null,
				label: ""
			};
			return {
				workspaceId: chosen.workspaceId,
				label: chosen.title || chosen.path
			};
		}
		/** Measure one element, reporting zero until the observer lands. */
		function useElementSize() {
			const ref = react.useRef(null);
			const fallback = typeof ResizeObserver === "undefined";
			const [size, setSize] = react.useState({
				width: fallback ? 1200 : 0,
				height: fallback ? 800 : 0
			});
			react.useEffect(() => {
				const element = ref.current;
				if (element === null) return void 0;
				const apply = (nextWidth, nextHeight) => {
					if (nextWidth <= 0 || nextHeight <= 0) return;
					setSize((current) => current.width === nextWidth && current.height === nextHeight ? current : {
						width: nextWidth,
						height: nextHeight
					});
				};
				const rect = element.getBoundingClientRect();
				apply(rect.width, rect.height);
				if (typeof ResizeObserver === "undefined") return void 0;
				const observer = new ResizeObserver((entries) => {
					const entry = entries[0];
					if (entry === void 0) return;
					apply(entry.contentRect.width, entry.contentRect.height);
				});
				observer.observe(element);
				return () => observer.disconnect();
			}, []);
			return {
				ref,
				size
			};
		}
		/** Build the page body over one Host runtime and the slot services. */
		function createGitRightbarPage(runtime) {
			return function GitRightbarPage(props) {
				const { ref, size } = useElementSize();
				const resolved = resolveWorkspace(props.useWorkspaces((state) => state.items), props.sessionId);
				const scopedRuntime = react.useMemo(() => scopeGitRuntimeToSession(runtime, props.sessionId), [runtime, props.sessionId]);
				let tabId;
				try {
					tabId = (typeof props.useTabInfo === "function" ? props.useTabInfo() : null)?.tab?.id;
				} catch {
					tabId = void 0;
				}
				const [prefs, setPrefs] = react.useState(() => readPrefs(props.sessionId));
				react.useEffect(() => {
					setPrefs(readPrefs(props.sessionId));
				}, [props.sessionId]);
				const updatePrefs = react.useCallback((next) => {
					setPrefs(next);
					writePrefs(props.sessionId, next);
				}, [props.sessionId]);
				const model = useGitRightbarModel({
					runtime: scopedRuntime,
					workspaceId: resolved.workspaceId,
					width: size.width,
					prefs,
					onPrefs: updatePrefs
				});
				const close = () => props.closeTab(tabId);
				return react.createElement("div", {
					ref,
					style: {
						display: "flex",
						flexDirection: "column",
						height: "100%",
						minHeight: 0
					}
				}, react.createElement(GitRightbarLayout, {
					size,
					workspaceLabel: resolved.label,
					model,
					onFullscreen: props.openFullscreen,
					onClose: close
				}));
			};
		}
		// src/git-workspace/window/rightbar/install.ts
		/** Normalize one thrown value into display text. */
		function errorText$2(cause) {
			if (cause instanceof Error) return cause.message;
			return String(cause);
		}
		/**
		* Toggle the Git page once.
		*
		* Cold boot can run the header launcher before the right column has mounted its
		* Session surface or claimed its tab types; `openTab` then throws "no session
		* surface is mounted" (or has no type to open). Callers retry while the result is
		* `retry` instead of making the user click a second time.
		* @param ctx - browser root context carrying the right-column services.
		* @returns what one attempt did.
		*/
		function toggleGitRightbar(ctx) {
			const tabs = lookup$1(ctx, "sidebarRightTabs");
			if (tabs === void 0 || tabs.get("git-window") === void 0) return {
				status: "retry",
				reason: "右侧栏标签类型尚未注册"
			};
			const face = lookup$1(ctx, "sidebarRight");
			if (face === void 0) return {
				status: "retry",
				reason: "右侧栏服务尚未挂载"
			};
			try {
				const active = face.active();
				if ((typeof face.isExpanded === "function" ? face.isExpanded() : true) && active !== void 0 && active.kind === "git-window") {
					face.close(active.id);
					return { status: "closed" };
				}
				lookup$1(ctx, "layout")?.openRightbar?.(true, true);
				face.openTab(GIT_RIGHTBAR_KIND);
				return { status: "opened" };
			} catch (cause) {
				return {
					status: "retry",
					reason: errorText$2(cause)
				};
			}
		}
		/**
		* Build the Session-header launcher: a real button that toggles the page.
		*
		* A rejected toggle used to reach only the console, which reads as a dead
		* button; the reason is shown beside it instead. The button reuses the Session
		* map launcher's classes, which the always-loaded plugin stylesheet owns.
		* @param ctx - browser root context carrying the service lookup.
		* @returns the registered header utility component.
		*/
		function createGitLauncher(ctx) {
			function GitLauncher() {
				const [error, setError] = react.useState(null);
				const pending = react.useRef(false);
				const timer = react.useRef(null);
				react.useEffect(() => () => {
					if (timer.current !== null) clearTimeout(timer.current);
				}, []);
				const attempt = (count) => {
					const result = toggleGitRightbar(ctx);
					if (result.status === "retry") {
						if (count >= 10) {
							pending.current = false;
							setError(result.reason);
							console.error("Git 右侧栏：切换失败", result.reason);
							return;
						}
						timer.current = setTimeout(() => {
							attempt(count + 1);
						}, 60);
						return;
					}
					pending.current = false;
					setError(null);
				};
				const onClick = () => {
					if (pending.current) return;
					pending.current = true;
					setError(null);
					attempt(0);
				};
				return react.createElement("span", { className: "dsm-launchWrap" }, react.createElement("button", {
					type: "button",
					className: "dsm-launch",
					title: "在右侧栏打开或关闭 Git",
					onClick
				}, "Git"), error === null ? null : react.createElement("span", { className: "dsm__error" }, error));
			}
			return GitLauncher;
		}
		/**
		* Register the Git right-column page, its tab type and the header launcher.
		* @param ctx - browser root context carrying the slot registry.
		*/
		function installGitRightbarPage(ctx) {
			const slots = lookup$1(ctx, "slots");
			if (slots === void 0) return;
			const runtime = createGitWindowRuntime();
			const openFullscreen = () => {
				lookup$1(ctx, "layout")?.openRightbar?.(true, true);
			};
			const closeTab = (tabId) => {
				const face = lookup$1(ctx, "sidebarRight");
				if (face === void 0) return;
				const active = face.active();
				const id = tabId ?? (active !== void 0 && active.kind === "git-window" ? active.id : void 0);
				if (id !== void 0) face.close(id);
			};
			const Page = createGitRightbarPage(runtime);
			const Body = (props) => {
				react.useEffect(() => {
					openFullscreen();
				}, []);
				return react.createElement(Page, {
					...props,
					openFullscreen,
					closeTab
				});
			};
			ctx.effect(() => slots.inject("sidebar.right.pane.tab", () => slots.register({
				name: "sidebar.right.pane.tab",
				key: GIT_RIGHTBAR_TYPE_ID
			}, Body)), "git-window: rightbar tab body");
			ctx.inject(["slots", "sidebarRightTabs"], (scope) => {
				const scopedSlots = lookup$1(scope, "slots");
				const tabs = lookup$1(scope, "sidebarRightTabs");
				if (scopedSlots === void 0 || tabs === void 0) return;
				const claim = createTypeClaimer(tabs);
				scope.effect(claim(GIT_RIGHTBAR_TYPE_ID, GIT_RIGHTBAR_KIND, () => "Git", () => "Git", () => "提交、差异与提交日志"), "git-window: rightbar tab type");
			});
			ctx.effect(() => slots.inject("conversation.session.header.utilities", () => slots.register({
				name: "conversation.session.header.utilities",
				id: GIT_RIGHTBAR_HEADER_ID,
				order: 41,
				label: () => "Git"
			}, createGitLauncher(ctx))), "git-window: header launcher");
		}
		// src/git-workspace/window/index.ts
		/** Sidebar entry id, also the `main` key the panel registers under. */
		const PANEL_ID = "git-workspace";
		/** Read one optional service. */
		function lookup(ctx, name) {
			return ctx.get(name);
		}
		/**
		* Register the Git tool window panel and its sidebar icon.
		* @param ctx - browser root context carrying the slot registry.
		*/
		function installGitWindowPanel(ctx) {
			const slots = lookup(ctx, "slots");
			if (slots === void 0) return;
			lookup(ctx, "layout");
			const Panel = createGitPanel(createGitWindowRuntime());
			ctx.effect(() => slots.inject("main", () => slots.register({
				name: "main",
				key: PANEL_ID
			}, Panel)), "git-window: main panel");
			ctx.effect(() => {
				return () => void 0;
			}, "git-window: restore panel");
		}
		/** 会话文件地址里路径段的标记。 */
		const SESSION_SEGMENT = "session";
		/**
		* 可引用预览的渲染器 id：文档预览包把每个预览实现注册成
		* `@deepseek-ai/dsh-client-ui-sidebar-documentpreview/<名字>`。
		*
		* 这里需要完整 id 而不是后缀，因为源码旁路要按 keyed slot 的 key 精确注册。
		*/
		const MARKDOWN_RENDERER_ID = "@deepseek-ai/dsh-client-ui-sidebar-documentpreview/markdown";
		/** 纯文本预览渲染器 id。 */
		const TEXT_RENDERER_ID = "@deepseek-ai/dsh-client-ui-sidebar-documentpreview/text";
		/** 代码预览渲染器 id。 */
		const CODE_RENDERER_ID = "@deepseek-ai/dsh-client-ui-sidebar-documentpreview/code";
		/** 截断说明的模板：数量写在里面，避免「为什么变短了」的疑问。 */
		const TRUNCATED_NOTE = "（选区过长，已截断：原文共 {total} 字）";
		/**
		* 识别预览实现 id 对应的引用形态。
		*
		* 预览实现 id 是文档预览包注册的完整包内路径，例如
		* `@deepseek-ai/dsh-client-ui-sidebar-documentpreview/markdown`。只按**后缀**判断，
		* 不锁死包名：预览实现可能随产品升级换包，但「末尾是 markdown/text/code」
		* 这条约定来自它自己的实现注册。
		* @param rendererId - 预览根节点上的 `data-document-preview` 值。
		* @returns 引用形态；该预览没有可引用文本时返回 `undefined`。
		*/
		function quoteKindOf(rendererId) {
			if (rendererId === null || rendererId === void 0 || rendererId === "") return void 0;
			if (rendererId.endsWith("/markdown") || rendererId.endsWith("/text")) return "prose";
			if (rendererId.endsWith("/code")) return "code";
		}
		/**
		* 从文件资源地址里取出工作区相对路径。
		*
		* 地址是 `dsh-resource://file/session/<sessionId>/<path>`，路径段逐段
		* `encodeURIComponent`（保留 `:` 供盘符使用），所以这里逐段解码回去。
		* 非会话地址（绝对地址等）返回 `undefined`，由调用方退化到绝对路径。
		* @param address - 预览根节点上的 `data-textpreview-url` 值。
		* @returns 相对路径；解析失败时为 `undefined`。
		*/
		function pathOfFileAddress(address) {
			return parseFileAddress(address)?.path;
		}
		/**
		* 解析会话文件地址：`dsh-resource://file/session/<sessionId>/<path>`。
		*
		* 路径段逐段 `encodeURIComponent`（保留 `:` 供盘符使用），这里逐段解码回去。
		* 不是会话范围的 `file` 地址（例如绝对地址）返回 `undefined`。
		* @param address - 预览根节点上的 `data-textpreview-url` 值。
		* @returns 会话 id 与相对路径；解析失败时为 `undefined`。
		*/
		function parseFileAddress(address) {
			if (address === null || address === void 0 || !address.startsWith("dsh-resource://file/")) return void 0;
			const segments = address.slice(20).split("/");
			if (segments.length < 3 || segments[0] !== SESSION_SEGMENT) return void 0;
			const sessionId = segments[1];
			if (sessionId === void 0 || sessionId === "") return void 0;
			const decoded = [];
			for (const segment of segments.slice(2)) try {
				decoded.push(decodeURIComponent(segment));
			} catch {
				return;
			}
			const path = decoded.join("/");
			return path === "" ? void 0 : {
				sessionId,
				path
			};
		}
		/**
		* 是否 Markdown 预览：它把源码渲染成 HTML，行号要回源码里找。
		* @param rendererId - 预览根节点上的 `data-document-preview` 值。
		* @returns 是 Markdown 渲染器时为 true。
		*/
		function isMarkdownRenderer(rendererId) {
			return typeof rendererId === "string" && rendererId.endsWith("/markdown");
		}
		/**
		* 拼「路径 + 行号」的来源坐标：单行写 `path:12`，多行写 `path:12-15`，
		* 行号未知时只写路径。
		* @param path - 文件路径（相对或绝对）。
		* @param lines - 行号范围。
		* @returns 来源坐标文本。
		*/
		function formatLocation(path, lines) {
			if (lines === void 0) return path;
			const start = Math.max(1, Math.trunc(lines.start));
			const end = Math.max(start, Math.trunc(lines.end));
			return end > start ? `${path}:${start}-${end}` : `${path}:${start}`;
		}
		/**
		* 把行号信息收敛成合法范围：任一端缺失或非正数视为「无行号」。
		* @param start - 选区起点行号（1-based）。
		* @param end - 选区终点行号（1-based）。
		* @returns 合法的行号范围，或 `undefined`。
		*/
		function lineRangeOf(start, end) {
			if (start === void 0 || end === void 0) return void 0;
			if (!Number.isFinite(start) || !Number.isFinite(end)) return void 0;
			if (start < 1 || end < 1) return void 0;
			return end >= start ? {
				start,
				end
			} : {
				start: end,
				end: start
			};
		}
		/**
		* 规整选区原文：统一换行符，去掉首尾空行，并抹掉每行行尾空白。
		*
		* 代码保留行首缩进（缩进是语义的一部分），因此这里**不**做整段 `trim`，
		* 只清理首尾换行与行尾空白。
		* @param raw - 从 DOM 投影出的原始文本。
		* @returns 可放进载荷的正文。
		*/
		function normalizeQuoteText(raw) {
			return raw.replace(/\r\n?/gu, "\n").replace(/^\n+/u, "").replace(/[ \t]+$/gmu, "").replace(/\n+$/u, "");
		}
		/**
		* 按上限截断正文；截断点尽量落在行边界，避免把一行代码劈成两半。
		* @param text - 规整后的正文。
		* @param limit - 字符上限，默认 {@link SELECTION_LIMIT}。
		* @returns 正文、是否截断、原始字符数。
		*/
		function clipQuoteText(text, limit = 100) {
			const total = text.length;
			if (total <= limit) return {
				text,
				truncated: false,
				total
			};
			const head = text.slice(0, Math.max(0, limit));
			const lastBreak = head.lastIndexOf("\n");
			return {
				text: lastBreak >= limit / 2 ? head.slice(0, lastBreak) : head,
				truncated: true,
				total
			};
		}
		/**
		* 计算一行 Markdown 引用：空行保留成裸 `>`，否则 `> ` 前缀。
		*
		* 源码本身可能是引用块（例如 README 里的 `> …`），先剥掉一层 `>` 再加我们的
		* 前缀，避免出现 `> > …` 的嵌套引用。
		* @param text - 正文。
		* @returns 引用块正文。
		*/
		function quoteBlock(text) {
			return text.split("\n").map((line) => {
				const dequoted = line.replace(/^\s{0,3}>\s?/u, "");
				return dequoted === "" ? ">" : `> ${dequoted}`;
			}).join("\n");
		}
		/**
		* 选定一段代码围栏长度：至少三个反引号，并且比正文里最长的反引号串多一个。
		* @param text - 代码正文。
		* @returns 可安全包裹正文的围栏。
		*/
		function fenceFor(text) {
			let longest = 0;
			for (const match of text.matchAll(/`+/gu)) longest = Math.max(longest, match[0].length);
			return "`".repeat(Math.max(3, longest + 1));
		}
		/**
		* 生成截断说明行；未截断时返回空串。
		* @param truncated - 是否截断。
		* @param total - 选区原始字符数。
		* @returns 说明行（不含前导换行）。
		*/
		function truncatedNote(truncated, total) {
			return truncated ? TRUNCATED_NOTE.replace("{total}", String(total)) : "";
		}
		/** 行首代码围栏标记。 */
		const FENCE_MARKER_RE = /^\s{0,3}(`{3,}|~{3,})/u;
		/**
		* 截断落在未闭合的代码围栏里时，回退到该围栏开头。
		*
		* 否则引用块里会留下一个「开着的」代码块，后面的内容（截断说明、用户接着写的
		* 问题）在渲染时可能被吞进代码块。宁可少引几行，也不留下坏结构。
		* @param text - 已截断的正文。
		* @returns 去掉未闭合围栏及其后内容的正文。
		*/
		function trimUnclosedFence(text) {
			const lines = text.split("\n");
			let fence;
			let openerIndex = -1;
			for (let index = 0; index < lines.length; index++) {
				const marker = FENCE_MARKER_RE.exec(lines[index] ?? "")?.[1];
				if (marker === void 0) continue;
				const char = marker.charAt(0);
				if (fence === void 0) {
					fence = {
						char,
						length: marker.length
					};
					openerIndex = index;
					continue;
				}
				if (char === fence.char && marker.length >= fence.length) {
					fence = void 0;
					openerIndex = -1;
				}
			}
			if (fence === void 0 || openerIndex < 0) return text;
			return lines.slice(0, openerIndex).join("\n");
		}
		/**
		* 截断后行号范围要跟着收窄：内容只留了前几行时，来源坐标不能继续声称覆盖整段
		* 选区，否则「路径:起止行」和正文对不上。
		* @param lines - 选区覆盖的原始行号范围。
		* @param kept - 截断后真正引用的正文。
		* @param truncated - 是否发生了截断。
		* @returns 与正文一致的行号范围。
		*/
		function effectiveLines(lines, kept, truncated) {
			if (lines === void 0 || !truncated) return lines;
			const covered = kept.split("\n").length - 1;
			return {
				start: lines.start,
				end: Math.min(lines.end, lines.start + covered)
			};
		}
		/**
		* 把一次选区构造成输入框载荷：来源坐标永远在最前面，内容在后。
		*
		* - 代码：```` ```绝对路径:12-15 ```` 围栏 + 正文 + 收尾围栏；截断说明放在围栏之后。
		* - 正文（Markdown / 纯文本）：首行 `绝对路径:12-15`，空行，`> ` 引用块内容；
		*   截断说明在最后。
		*
		* @param input - 选区与来源信息。
		* @returns 完整载荷、截断标记与原始字符数。
		*/
		function buildQuotePayload(input) {
			const clipped = clipQuoteText(normalizeQuoteText(input.text));
			const trimmed = clipped.truncated ? trimUnclosedFence(clipped.text).trimEnd() : clipped.text;
			const kept = trimmed === "" ? clipped.text : trimmed;
			const lines = effectiveLines(input.lines, kept, clipped.truncated);
			const location = formatLocation(input.path, lines);
			const note = truncatedNote(clipped.truncated, clipped.total);
			if (input.kind === "code") {
				const fence = fenceFor(kept);
				const body = `${fence}${location}\n${kept}\n${fence}`;
				return {
					text: note === "" ? body : `${body}\n\n${note}`,
					truncated: clipped.truncated,
					total: clipped.total
				};
			}
			const body = `${location}\n\n${quoteBlock(kept)}`;
			return {
				text: note === "" ? body : `${body}\n\n${note}`,
				truncated: clipped.truncated,
				total: clipped.total
			};
		}
		/**
		* 插入前的分隔：让引用从新的一段开始，而不是接在已输入的半句话后面。
		*
		* 空草稿不加前缀；草稿在插入点前已经是空行时不重复补空行。
		* @param draft - 当前草稿全文。
		* @param at - 插入点（`captureInsertion()` 的 start）。
		* @returns 需要先插入的前缀（`''`、`'\n'` 或 `'\n\n'`）。
		*/
		function insertionPrefix(draft, at) {
			const before = draft.slice(0, Math.max(0, Math.min(at, draft.length)));
			if (before.trim() === "") return "";
			if (before.endsWith("\n\n")) return "";
			return before.endsWith("\n") ? "\n" : "\n\n";
		}
		// src/quote-to-chat/dom.ts
		/**
		* 从预览 DOM 里读回选区的源码行号。
		*
		* 预览的两种可引用渲染器各自暴露了行号：
		* - 纯文本渲染器：每个行元素带 `data-textpreview-line`（页偏移后的绝对行号），
		*   产品自己的滚动定位也用它；
		* - 代码渲染器：每一行是 `pre .line`，产品自己的「跳到第 N 行」就是按这个
		*   顺序索引（`querySelectorAll("pre .line").item(line - 1)`），所以这里用同
		*   一套索引；
		* - Markdown 渲染器把源码渲染成了 HTML，行号与源码没有稳定映射，因此不给
		*   行号（来源行只写路径）。
		*
		* DOM 依赖被收成两个最小接口（{@link ElementLike}、{@link QueryRootLike}），
		* 真实元素结构上满足它们，单测可以用普通对象搭树。
		*
		* @module dsh-session-map/quote-to-chat/dom
		*/
		/** 纯文本渲染器的行号属性。 */
		const PLAIN_LINE_ATTRIBUTE = "data-textpreview-line";
		/** 代码行的结构选择器：与产品自己跳行时的选择器保持一致。 */
		const CODE_LINE_SELECTOR = ".line";
		/** 代码行在根内的枚举选择器。 */
		const CODE_LINES_QUERY = "pre .line";
		/**
		* 把一个未知节点抬成元素：元素返回自身，文本/注释节点返回其父元素。
		* @param node - 任意 DOM 节点。
		* @returns 元素切片，或 `null`。
		*/
		function asElement(node) {
			if (node === null || typeof node !== "object") return null;
			const candidate = node;
			if (typeof candidate.getAttribute === "function") return node;
			return candidate.parentElement ?? null;
		}
		/**
		* 读取元素上的 1-based 行号。
		* @param element - 行元素。
		* @returns 行号；元素不存在或属性非法时为 `undefined`。
		*/
		function lineNumberOf(element) {
			if (element === null) return void 0;
			const value = element.getAttribute(PLAIN_LINE_ATTRIBUTE);
			if (value === null || !/^\d+$/u.test(value)) return void 0;
			const line = Number(value);
			return line > 0 ? line : void 0;
		}
		/**
		* 找最近的、带源码行号的祖先行元素（纯文本渲染器）。
		* @param node - 选区端点。
		* @returns 行元素，或 `null`。
		*/
		function plainRowOf(node) {
			let element = asElement(node);
			while (element !== null) {
				if (element.getAttribute(PLAIN_LINE_ATTRIBUTE) !== null) return element;
				element = element.parentElement;
			}
			return null;
		}
		/** 上一个带行号的兄弟行（跨过行内的其它元素）。 */
		function previousPlainRow(row) {
			let sibling = row?.previousElementSibling ?? null;
			while (sibling !== null) {
				if (sibling.getAttribute(PLAIN_LINE_ATTRIBUTE) !== null) return sibling;
				sibling = sibling.previousElementSibling;
			}
			return null;
		}
		/**
		* 找最近的代码行元素。
		* @param node - 选区端点。
		* @returns `.line` 元素，或 `null`。
		*/
		function codeLineOf(node) {
			let element = asElement(node);
			while (element !== null) {
				if (element.matches(CODE_LINE_SELECTOR)) return element;
				element = element.parentElement;
			}
			return null;
		}
		/** 上一个代码行兄弟（跨过行内的 token 元素）。 */
		function previousCodeLine(line) {
			let sibling = line?.previousElementSibling ?? null;
			while (sibling !== null) {
				if (sibling.matches(CODE_LINE_SELECTOR)) return sibling;
				sibling = sibling.previousElementSibling;
			}
			return null;
		}
		/**
		* 代码行在根内的 1-based 行号。
		* @param root - 代码内容的容器（`[data-code-block-content]`）。
		* @param line - 行元素。
		* @returns 行号；不在枚举里时为 `undefined`。
		*/
		function codeLineNumberOf(root, line) {
			if (root === null || line === null) return void 0;
			const rows = root.querySelectorAll(CODE_LINES_QUERY);
			for (let index = 0; index < rows.length; index++) if (rows[index] === line) return index + 1;
		}
		/** 选区是否结束在某一行的第 0 个字符之前（此时最后一字符属于上一行）。 */
		function endsBeforeContent(range) {
			return range.endOffset === 0;
		}
		/**
		* 解析一个选区覆盖的源码行号范围。
		*
		* 端点落在行首时（`endOffset === 0`）回退到上一行：用户把选区拖到下一行开头，
		* 实际引用的是上一行的末尾。
		*
		* @param range - 浏览器选区。
		* @param kind - 引用形态（决定按哪种行号来源读取）。
		* @param codeRoot - 代码内容容器，仅代码形态需要。
		* @returns 行号范围；渲染器不暴露行号或解析失败时为 `undefined`。
		*/
		function selectionLineRange(range, kind, codeRoot) {
			if (kind === "prose") {
				const start = lineNumberOf(plainRowOf(range.startContainer));
				let endRow = plainRowOf(range.endContainer);
				if (endsBeforeContent(range)) {
					const previous = previousPlainRow(endRow);
					if (previous !== null) endRow = previous;
				}
				return lineRangeOf(start, lineNumberOf(endRow));
			}
			const start = codeLineNumberOf(codeRoot, codeLineOf(range.startContainer));
			let endLine = codeLineOf(range.endContainer);
			if (endsBeforeContent(range)) {
				const previous = previousCodeLine(endLine);
				if (previous !== null) endLine = previous;
			}
			return lineRangeOf(start, codeLineNumberOf(codeRoot, endLine));
		}
		/** 浮层与选区之间留出的距离。 */
		const BUBBLE_GAP = 8;
		/** 浮层距视口上下的最小距离。 */
		const BUBBLE_INSET = 8;
		/**
		* 算浮层该放哪。
		* @param rect - 选区矩形，视口坐标。
		* @param viewport - 视口尺寸。
		* @param coarse - 主要输入设备是否为触屏。
		* @returns 浮层的左上角坐标。
		*/
		function placeBubble(rect, viewport, coarse) {
			const center = rect.left + rect.width / 2;
			const x = viewport.width > 168 ? Math.min(Math.max(center, 84), viewport.width - 84) : viewport.width / 2;
			const above = rect.top - 26 - BUBBLE_GAP;
			const below = rect.top + rect.height + BUBBLE_GAP;
			const maxY = viewport.height - 26 - BUBBLE_INSET;
			let y;
			if (coarse) y = below + 26 > maxY ? above : below;
			else y = above < BUBBLE_INSET ? below : above;
			y = Math.min(Math.max(y, BUBBLE_INSET), Math.max(BUBBLE_INSET, maxY));
			return {
				x,
				y
			};
		}
		// src/quote-to-chat/project.ts
		/** 文本节点标记，与 DOM 的 `Node.TEXT_NODE` 对齐。 */
		const TEXT_NODE = 3;
		/** 项目符号/分栏等块级标签：它们之间需要一个换行。 */
		const BLOCK_TAGS = /* @__PURE__ */ new Set([
			"ADDRESS",
			"ARTICLE",
			"ASIDE",
			"BLOCKQUOTE",
			"CAPTION",
			"DD",
			"DETAILS",
			"DIV",
			"DL",
			"DT",
			"FIELDSET",
			"FIGCAPTION",
			"FIGURE",
			"FOOTER",
			"FORM",
			"H1",
			"H2",
			"H3",
			"H4",
			"H5",
			"H6",
			"HEADER",
			"HR",
			"LI",
			"MAIN",
			"NAV",
			"OL",
			"P",
			"PRE",
			"SECTION",
			"SUMMARY",
			"TABLE",
			"TBODY",
			"TD",
			"TFOOT",
			"TH",
			"THEAD",
			"TR",
			"UL"
		]);
		/** 元素是否处在一个「不可引用」的子树上。 */
		function excluded(node) {
			const getAttribute = node.getAttribute;
			if (getAttribute === void 0) return false;
			const hidden = getAttribute.call(node, "hidden");
			if (hidden !== null && hidden !== void 0) return true;
			const inert = getAttribute.call(node, "inert");
			if (inert !== null && inert !== void 0) return true;
			const excludedFlag = getAttribute.call(node, "data-text-interaction-exclude");
			if (excludedFlag !== null && excludedFlag !== void 0) return true;
			const banner = getAttribute.call(node, "data-code-block-banner");
			if (banner !== null && banner !== void 0) return true;
			return getAttribute.call(node, "aria-hidden") === "true";
		}
		/** 元素的 class 是否含有给定的 token。 */
		function hasClassToken(node, token) {
			const className = node.className;
			if (typeof className !== "string") return false;
			return className.split(/\s+/u).includes(token);
		}
		/** 代码预览的一行（产品的 CodeBlock 用 `.line` 包一行源码）。 */
		function isCodeLine(node) {
			return (node.tagName ?? "").toUpperCase() === "SPAN" && hasClassToken(node, "line");
		}
		/** 纯文本预览的一行（产品在行元素上标了 1-based 源码行号）。 */
		function isPlainRow(node) {
			const line = node.getAttribute?.("data-textpreview-line");
			return line !== null && line !== void 0;
		}
		/** 元素是否为块级：标签在块级集合里，或属于两种预览的行。 */
		function isBlock(node) {
			if (node.nodeType !== 1) return false;
			return BLOCK_TAGS.has((node.tagName ?? "").toUpperCase()) || isCodeLine(node) || isPlainRow(node);
		}
		/** 元素节点的子节点列表（文本节点为空）。 */
		function childrenOf(node) {
			if (node.childNodes === void 0) return [];
			return Array.from(node.childNodes);
		}
		/**
		* 按块边界拼接一组兄弟节点：块级兄弟之间补一个换行，文本节点直接相连。
		* @param children - 兄弟节点。
		* @returns 拼接后的文本。
		*/
		function projectChildren(children) {
			let text = "";
			let previous = null;
			for (const child of children) {
				const piece = project(child);
				if (piece !== "" && previous !== null && text !== "") {
					if ((isBlock(child) || isBlock(previous)) && !text.endsWith("\n") && !piece.startsWith("\n")) text += "\n";
				}
				text += piece;
				if (piece !== "") previous = child;
			}
			return text;
		}
		/**
		* 投影一个节点。
		* @param node - 片段或子树。
		* @returns 可见文本；行尾为 `\n`，未经裁剪。
		*/
		function project(node) {
			if (node.nodeType === TEXT_NODE) return node.data ?? "";
			if (node.nodeType !== 1) return projectChildren(childrenOf(node));
			if (excluded(node)) return "";
			if ((node.tagName ?? "").toUpperCase() === "BR") return "\n";
			const children = childrenOf(node);
			if (children.length === 0) return "";
			if (children.every(isPlainRow)) return children.map((child) => project(child)).join("");
			if (children.every(isCodeLine)) return children.map((child) => project(child)).join("\n");
			return projectChildren(children);
		}
		/**
		* 选区文本的投影入口：片段 → 文本。
		*
		* 投影规则按结构自适应，两种形态走同一套规则；`kind` 参数保留给未来分形态
		* 微调（例如给 Markdown 保留空行）。
		* @param fragment - 选区克隆片段。
		* @param _kind - 引用形态。
		* @returns 可见文本。
		*/
		function projectSelectionText(fragment, _kind) {
			return project(fragment);
		}
		// src/quote-to-chat/source.ts
		/**
		* 把 Markdown 预览里的选区映射回源码行号，并把内容换成源码原文。
		*
		* Markdown 预览渲染的是 HTML：`#`、`**`、链接目标、列表标记都不在 DOM 里，
		* 因此 DOM 本身给不出行号。这里走反方向：把**源码**投影成「渲染后的可见
		* 文本 + 每个字符的源码行号」，再用同一套规则投影选区，做一次子串匹配。
		*
		* 投影规则与 `project.ts` 的 DOM 投影对齐：
		* - 行内标记（`**` `_` `` ` `` `~~`）不可见，去掉；转义字符保留被转义的那个；
		* - 链接/图片只保留可见文本，自动链接保留 URL；
		* - 行首的标题/引用/列表标记去掉；表格竖线变成空格；
		* - 代码围栏行本身不可见，块内代码原样保留；
		* - 分隔线（`---`、`***`、表格分隔行）不产生文本；
		* - 所有空白折叠成一个空格（渲染后的段落换行、DOM 块边界都表现为空白）。
		*
		* 匹配失败时退回「前后两段文字」定位；仍然失败就返回 `undefined`，由调用方
		* 降级为不带行号。
		*
		* @module dsh-session-map/quote-to-chat/source
		*/
		/** 代码围栏的开头/结尾标记：三个以上的反引号或波浪线。 */
		const FENCE_LINE_RE = /^\s{0,3}(`{3,}|~{3,})/u;
		/** 分隔线 / setext 下划线：渲染后没有对应文本。 */
		const RULE_LINE_RE = /^\s{0,3}([-=*_])(?:\s*\1){2,}\s*$/u;
		/** 表格分隔行（`| --- | :--: |`）。 */
		const TABLE_SEPARATOR_RE = /^\s*\|?[\s:|-]+\|?\s*$/u;
		/** 标题标记。 */
		const HEADING_RE = /^\s{0,3}#{1,6}\s+/u;
		/** 引用标记；可能连续多层。 */
		const BLOCKQUOTE_RE = /^\s{0,3}>\s?/u;
		/** 列表项标记。 */
		const LIST_MARKER_RE = /^\s{0,3}(?:[-*+]|\d{1,9}[.)])\s+/u;
		/** 自动链接：保留 URL 本身。 */
		const AUTOLINK_RE = /<((?:https?|mailto):[^>]*)>/giu;
		/** 普通 HTML 标签：渲染后没有文本。 */
		const HTML_TAG_RE = /<\/?[a-zA-Z][^>]*>/gu;
		/** 行内代码/强调标记本身。 */
		const INLINE_MARK_RE = /[*_~`]/gu;
		/** 转义序列：反斜杠不可见。 */
		const ESCAPE_RE = /\\([\\`*_{}[\]()#+.!~-])/gu;
		/** 是否空白字符。 */
		function isSpace(char) {
			return char === " " || char === "	" || char === "\n" || char === "\r";
		}
		/**
		* 去掉 Markdown 行内标记，只留下渲染后能看见的字符。
		*
		* 同一函数同时用于源码与选区文本：有些 CJK 场景下强调标记不会被解析（例如
		* `**文本**：`），两边同时保留/去掉同样的字符，匹配才不会因为解析差异而失败。
		* @param text - 源码行或选区文本。
		* @returns 去掉不可见标记后的文本。
		*/
		function stripInlineMarkers(text) {
			let value = text;
			value = value.replace(/!?\[([^\]]*)\]\([^)]*\)/gu, "$1");
			value = value.replace(/!?\[([^\]]*)\]\[[^\]]*\]/gu, "$1");
			value = value.replace(AUTOLINK_RE, "$1");
			value = value.replace(HTML_TAG_RE, "");
			value = value.replace(ESCAPE_RE, "$1");
			value = value.replace(INLINE_MARK_RE, "");
			return value;
		}
		/**
		* 把字符序列折叠成「空白单空格」的投影，同时保留每个字符的源码行号。
		* @param chars - 原始字符序列。
		* @param lineNumbers - 与 `chars` 等长的行号。
		* @returns 折叠后的投影。
		*/
		function collapse(chars, lineNumbers) {
			const text = [];
			const lines = [];
			let previousSpace = false;
			for (let index = 0; index < chars.length; index++) {
				const char = chars[index] ?? "";
				const line = lineNumbers[index] ?? 1;
				if (isSpace(char)) {
					if (text.length === 0 || previousSpace) continue;
					text.push(" ");
					lines.push(line);
					previousSpace = true;
					continue;
				}
				text.push(char);
				lines.push(line);
				previousSpace = false;
			}
			if (previousSpace && text.length > 0) {
				text.pop();
				lines.pop();
			}
			return {
				text: text.join(""),
				lines
			};
		}
		/**
		* 把 Markdown 源码投影成「可见文本 + 行号」。
		* @param source - 文件源码（可以只是已加载的前若干页）。
		* @returns 源码投影。
		*/
		function projectMarkdownSource(source) {
			const rawLines = source.replace(/\r\n?/gu, "\n").split("\n");
			const chars = [];
			const lineNumbers = [];
			let fence;
			for (let index = 0; index < rawLines.length; index++) {
				const raw = rawLines[index] ?? "";
				const lineNumber = index + 1;
				const marker = FENCE_LINE_RE.exec(raw)?.[1];
				if (marker !== void 0) {
					const char = marker.charAt(0);
					if (fence === void 0) {
						fence = {
							char,
							length: marker.length
						};
						chars.push(" ");
						lineNumbers.push(lineNumber);
						continue;
					}
					if (char === fence.char && marker.length >= fence.length) {
						fence = void 0;
						chars.push(" ");
						lineNumbers.push(lineNumber);
						continue;
					}
				}
				const inFence = fence !== void 0;
				if (!inFence && (RULE_LINE_RE.test(raw) || TABLE_SEPARATOR_RE.test(raw))) {
					chars.push(" ");
					lineNumbers.push(lineNumber);
					continue;
				}
				let body = raw;
				if (!inFence) {
					body = body.replace(HEADING_RE, "");
					while (BLOCKQUOTE_RE.test(body)) body = body.replace(BLOCKQUOTE_RE, "");
					body = body.replace(LIST_MARKER_RE, "");
					body = body.replace(/\|/gu, " ");
				}
				body = stripInlineMarkers(body);
				for (let offset = 0; offset < body.length; offset++) {
					chars.push(body[offset] ?? "");
					lineNumbers.push(lineNumber);
				}
				chars.push(" ");
				lineNumbers.push(lineNumber);
			}
			return collapse(chars, lineNumbers);
		}
		/**
		* 把选区文本投影成与源码投影同构的匹配串。
		* @param selected - 从 DOM 投影出的可见文本。
		* @returns 折叠空白后的匹配串。
		*/
		function normalizeSelectionForMatch(selected) {
			const chars = [...stripInlineMarkers(selected.replace(/\r\n?/gu, "\n"))];
			return collapse(chars, chars.map(() => 1)).text;
		}
		/**
		* 在投影文本里找某个下标最近的「非空白字符」所在行。
		* @param projection - 源码投影。
		* @param index - 起点下标。
		* @param backward - 是否向前（下标递减）搜索。
		* @returns 行号；找不到时为 `undefined`。
		*/
		function edgeLine(projection, index, backward) {
			const step = backward ? -1 : 1;
			for (let cursor = index; cursor >= 0 && cursor < projection.text.length; cursor += step) if (!isSpace(projection.text[cursor] ?? "")) return projection.lines[cursor];
		}
		/**
		* 把投影区间换算成源码行号范围。
		* @param projection - 源码投影。
		* @param start - 匹配起点下标。
		* @param end - 匹配终点下标（含）。
		* @returns 行号范围。
		*/
		function rangeOf(projection, start, end) {
			return lineRangeOf(edgeLine(projection, start, false), edgeLine(projection, end, true));
		}
		/**
		* 用前后两段文字定位：整段匹配不上时（选区里混进了未解析的行内标记等），
		* 用开头/结尾片段各找一个位置。
		* @param projection - 源码投影。
		* @param needle - 归一化后的选区。
		* @returns 行号范围。
		*/
		function locateByEdges(projection, needle) {
			const edge = Math.min(40, needle.length);
			if (edge < 6) return void 0;
			const head = needle.slice(0, edge);
			const headAt = projection.text.indexOf(head);
			if (headAt < 0) return void 0;
			const startLine = edgeLine(projection, headAt, false);
			const tail = needle.slice(-edge);
			const tailAt = projection.text.indexOf(tail, headAt + head.length);
			return lineRangeOf(startLine, tailAt < 0 ? startLine : edgeLine(projection, tailAt + tail.length - 1, true));
		}
		/**
		* 把选中的可见文本映射回源码行号。
		* @param source - 文件源码（已加载的部分即可）。
		* @param selected - 从 DOM 投影出的选区文本。
		* @returns 行号范围；匹配不到时为 `undefined`。
		*/
		function sourceLineRange(source, selected) {
			const projection = projectMarkdownSource(source);
			const needle = normalizeSelectionForMatch(selected);
			if (needle === "") return void 0;
			const at = projection.text.indexOf(needle);
			if (at >= 0) return rangeOf(projection, at, at + needle.length - 1);
			return locateByEdges(projection, needle);
		}
		/**
		* 取源码里某段行号范围的原文（保留 Markdown 标记与缩进）。
		* @param source - 文件源码。
		* @param lines - 1-based 行号范围。
		* @returns 源码原文；范围无效时为 `undefined`。
		*/
		function sourceTextOfLines(source, lines) {
			if (lines === void 0) return void 0;
			const rawLines = source.replace(/\r\n?/gu, "\n").split("\n");
			const start = Math.max(1, Math.trunc(lines.start));
			const end = Math.min(rawLines.length, Math.trunc(lines.end));
			if (start > end) return void 0;
			const text = rawLines.slice(start - 1, end).join("\n");
			return text === "" ? void 0 : text;
		}
		// src/quote-to-chat/action.ts
		/**
		* 右侧栏文件预览里的「引用到对话」浮动按钮。
		*
		* 挂载点是 `sidebar.right.tab.document.actions`（预览头工具栏，Session 作用域），
		* 因此组件拿到产品注入的标准 Session props：`absolutePath`（owner 给的预览文件
		* 绝对路径）与 `inputActions`（当前会话输入框的公开动作面）。组件自身在工具栏里
		* 只画一个隐藏锚点，真正的按钮 portal 到 `document.body`，跟随选区定位。
		*
		* 交互约定与聊天里原生的「引用文本」一致：
		* - 拖选过程中不打扰；松手（或键盘选完）后才评估选区；
		* - 选区必须完全/起始于预览内容区，且渲染器是可引用形态（markdown/text/code）；
		* - 点击按钮时用 `pointerdown.preventDefault()` 保住选区，再把载荷插进输入框。
		*
		* 插入走 `inputActions.insertText(text, captureInsertion())`——和产品自己插入文本
		* 同一条修订号保护通道；输入框正忙（提交中）或草稿在点击瞬间变化时返回 false，
		* 这里只留一条 console.warn，不弹卡片。
		*
		* @module dsh-session-map/quote-to-chat/action
		*/
		/** 气泡文案；与聊天里的原生引用区分开，明确这是「进对话」。 */
		const BUBBLE_LABEL = "引用到对话";
		/** 预览根节点标记：产品在 `PreviewFrame` 上写的渲染器 id。 */
		const PREVIEW_ROOT_SELECTOR = "[data-document-preview]";
		/** 预览内容区标记：选区必须落在这里面（工具栏不算）。 */
		const PREVIEW_CONTENT_SELECTOR = "[data-textpreview-content]";
		/** 预览正文标记：可引用文本都在这里面（Markdown 的浮动大纲等旁挂件不在）。 */
		const PREVIEW_BODY_SELECTOR = "[data-textpreview-body]";
		/** 资源地址标记：从里面解析工作区相对路径。 */
		const PREVIEW_URL_ATTRIBUTE = "data-textpreview-url";
		/** 代码渲染器的滚动容器，行号按它内部的 `pre .line` 顺序数。 */
		const CODE_CONTENT_SELECTOR = "[data-code-block-content]";
		/** 把任意节点抬成元素（文本节点取父元素）。 */
		function elementOf(node) {
			if (node === null || typeof node !== "object") return null;
			if (node instanceof Element) return node;
			return node.parentElement ?? null;
		}
		/**
		* 造一个绑定到插件生命周期的「引用到对话」工具栏条目。
		* @returns 可注册进 `sidebar.right.tab.document.actions` 的组件。
		*/
		function createQuoteToChatAction() {
			function QuoteToChatAction(props) {
				const anchorRef = react.useRef(null);
				const bubbleRef = react.useRef(null);
				const [bubble, setBubble] = react.useState(null);
				const commitRef = react.useRef(() => {});
				const payloadRef = react.useRef(null);
				const coarse = useCoarsePointer();
				const draft = props.useInput === void 0 ? "" : props.useInput((state) => state.draft);
				const latest = react.useRef({
					draft: "",
					absolutePath: void 0,
					inputActions: void 0,
					coarse: false
				});
				latest.current = {
					draft,
					absolutePath: props.absolutePath,
					inputActions: props.inputActions,
					coarse
				};
				react.useEffect(() => {
					const anchor = anchorRef.current;
					if (anchor === null) return;
					const doc = anchor.ownerDocument;
					const view = doc.defaultView;
					if (view === null) return;
					const root = elementOf(anchor.closest(PREVIEW_ROOT_SELECTOR));
					const content = elementOf(root?.querySelector(PREVIEW_CONTENT_SELECTOR) ?? null);
					if (root === null || content === null) return;
					const surface = elementOf(content.querySelector(PREVIEW_BODY_SELECTOR) ?? null) ?? content;
					/** 隐藏浮层（幂等；同一状态 React 会跳过重渲染）。 */
					const hide = () => {
						setBubble(null);
					};
					/** 读当前选区并判断它能否被引用。 */
					const readTarget = () => {
						const selection = view.getSelection();
						if (selection === null || selection.rangeCount !== 1 || selection.isCollapsed) return null;
						const range = selection.getRangeAt(0);
						if (!surface.contains(range.startContainer) || !surface.contains(range.endContainer)) return null;
						const kind = quoteKindOf(root.getAttribute("data-document-preview"));
						if (kind === void 0) return null;
						return {
							range,
							kind
						};
					};
					/**
					* 把一次选区构造成待插入的引用载荷；构不成时返回 null。
					* 浮层出现时先算一次并存起来：触屏上点按会收起选区，点击时再读可能已经读不到。
					*/
					const buildPayload = (target) => {
						const projected = projectSelectionText(target.range.cloneContents(), target.kind);
						const path = latest.current.absolutePath ?? pathOfFileAddress(root.getAttribute(PREVIEW_URL_ATTRIBUTE)) ?? "";
						if (projected.trim() === "" || path === "") return null;
						const rendererId = root.getAttribute("data-document-preview");
						const source = loadedSourceOf(root);
						const codeRoot = target.kind === "code" ? content.querySelector(CODE_CONTENT_SELECTOR) ?? content : null;
						const lines = target.kind === "prose" && isMarkdownRenderer(rendererId) ? source === void 0 ? void 0 : sourceLineRange(source, projected) : selectionLineRange(target.range, target.kind, codeRoot);
						const text = source === void 0 ? void 0 : sourceTextOfLines(source, lines);
						return buildQuotePayload({
							kind: target.kind,
							text: text ?? projected,
							path,
							lines
						}).text;
					};
					/** 选区有效时按选区矩形摆放浮层。 */
					const evaluate = () => {
						const target = readTarget();
						if (target === null) {
							payloadRef.current = null;
							hide();
							return;
						}
						const rect = target.range.getBoundingClientRect();
						if (rect.width <= 0 && rect.height <= 0) {
							payloadRef.current = null;
							hide();
							return;
						}
						const payload = buildPayload(target);
						if (payload === null) {
							payloadRef.current = null;
							hide();
							return;
						}
						payloadRef.current = payload;
						setBubble(placeBubble({
							left: rect.left,
							top: rect.top,
							width: rect.width,
							height: rect.height
						}, {
							width: view.innerWidth,
							height: view.innerHeight
						}, latest.current.coarse));
					};
					/** 点击气泡：把缓存的载荷插入当前会话输入框。 */
					const commit = () => {
						const payload = payloadRef.current;
						const inputActions = latest.current.inputActions;
						if (payload === null || inputActions === void 0) {
							hide();
							return;
						}
						const span = inputActions.captureInsertion();
						if (!inputActions.insertText(`${insertionPrefix(latest.current.draft, span.start)}${payload}

---

`, span)) console.warn("[quote-to-chat] 引用插入失败：输入框正忙，或草稿在点击后发生变化");
						payloadRef.current = null;
						hide();
					};
					commitRef.current = commit;
					let pointerDown = false;
					const onPointerDown = (event) => {
						const target = event.target;
						if (bubbleRef.current !== null && target instanceof Node && bubbleRef.current.contains(target)) return;
						pointerDown = true;
						hide();
					};
					const onPointerUp = () => {
						pointerDown = false;
						evaluate();
					};
					const onSelectionChange = () => {
						if (!pointerDown) evaluate();
					};
					const onScroll = () => {
						hide();
					};
					const onKeyDown = (event) => {
						if (event.key === "Escape") hide();
					};
					const onResize = () => {
						hide();
					};
					const onBlur = () => {
						hide();
					};
					const onVisibilityChange = () => {
						if (doc.hidden) hide();
					};
					doc.addEventListener("selectionchange", onSelectionChange);
					doc.addEventListener("pointerdown", onPointerDown, true);
					doc.addEventListener("pointerup", onPointerUp, true);
					doc.addEventListener("scroll", onScroll, true);
					doc.addEventListener("keydown", onKeyDown, true);
					doc.addEventListener("visibilitychange", onVisibilityChange);
					view.addEventListener("resize", onResize);
					view.addEventListener("blur", onBlur);
					let observer = null;
					if (typeof view.IntersectionObserver === "function") {
						observer = new view.IntersectionObserver((entries) => {
							if (entries.every((entry) => !entry.isIntersecting)) hide();
						});
						observer.observe(root);
					}
					return () => {
						doc.removeEventListener("selectionchange", onSelectionChange);
						doc.removeEventListener("pointerdown", onPointerDown, true);
						doc.removeEventListener("pointerup", onPointerUp, true);
						doc.removeEventListener("scroll", onScroll, true);
						doc.removeEventListener("keydown", onKeyDown, true);
						doc.removeEventListener("visibilitychange", onVisibilityChange);
						view.removeEventListener("resize", onResize);
						view.removeEventListener("blur", onBlur);
						observer?.disconnect();
					};
				}, []);
				const portal = bubble === null || typeof document === "undefined" ? null : (0, react_dom.createPortal)(react.createElement("button", {
					ref: bubbleRef,
					type: "button",
					className: "dsm-quote",
					style: {
						left: `${bubble.x}px`,
						top: `${bubble.y}px`
					},
					title: BUBBLE_LABEL,
					"aria-label": BUBBLE_LABEL,
					onPointerDown: (event) => {
						event.preventDefault();
					},
					onClick: () => {
						commitRef.current();
					}
				}, BUBBLE_LABEL), document.body);
				return react.createElement(react.Fragment, null, react.createElement("span", {
					ref: anchorRef,
					className: "dsm-quote__anchor",
					hidden: true
				}), portal);
			}
			return QuoteToChatAction;
		}
		// src/quote-to-chat/css.ts
		/**
		* 「引用到对话」浮层按钮的样式。
		*
		* 产品没有对外的 `styles` 服务（动态运行时之外），所以样式以字符串形式由插件
		* 自己注入。视觉直接对齐产品的原生引用气泡（`message-quotes` 的
		* `QuoteSelection`）：同一组主题 token、同样的胶囊形状与投影——这样文件预览里
		* 的引用按钮和聊天里的「引用文本」看起来是同一个东西。
		*
		* @module dsh-session-map/quote-to-chat/css
		*/
		/** 浮层按钮样式；类名带 `dsm-` 前缀，避免与产品样式冲突。 */
		const QUOTE_CSS = `
/* 工具栏里只放一个不可见锚点：浮层定位需要它当 DOM 锚。 */
.dsm-quote__anchor {
  display: none;
}

/* 与产品原生引用气泡同款：floating fill + elevation panel + 胶囊圆角。 */
.dsm-quote {
  position: fixed;
  z-index: 9999;
  transform: translateX(-50%);
  corner-shape: round;
  background: var(--dsw-alias-button-floating-fill);
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l3);
  box-shadow: var(--dsw-elevation-panel);
  color: var(--dsw-alias-label-primary);
  font: var(--dsw-font-xs-13);
  cursor: pointer;
  border: none;
  border-radius: 999px;
  padding: 5px 10px;
  white-space: nowrap;
  user-select: none;
  -webkit-user-select: none;
}

.dsm-quote:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
}

@media (hover: hover) {
  .dsm-quote:hover {
    background: var(--dsw-alias-button-floating-hover);
  }
}

/* 触屏：浮层要能用手指点中，所以加高、加宽内边距。 */
@media (hover: none), (pointer: coarse) {
  .dsm-quote {
    min-height: 36px;
    padding: 8px 14px;
    font-size: 13px;
    line-height: 20px;
  }
}
`;
		// src/quote-to-chat/index.ts
		/** 预览头工具栏的 list slot（由文档预览包声明）。 */
		const SLOT = "sidebar.right.tab.document.actions";
		/** 渲染器专属控件插槽：正文 owner 在这里把已加载源码交给旁路组件。 */
		const RENDERER_SLOT = "sidebar.right.tab.document.action";
		/** 需要登记源码的渲染器：本功能可引用的三种预览。 */
		const SOURCE_RENDERERS = [
			MARKDOWN_RENDERER_ID,
			TEXT_RENDERER_ID,
			CODE_RENDERER_ID
		];
		/** 本条目在工具栏里的稳定 id。 */
		const ENTRY_ID = "session-map-quote-to-chat";
		/** 排在预览自带控件之后、其它动作之前。 */
		const ENTRY_ORDER = 30;
		/**
		* 安装「引用到对话」：注入样式，并在工具栏插槽声明后注册条目。
		* @param ctx - 浏览器根上下文。
		*/
		function installQuoteToChat(ctx) {
			const slots = lookup$1(ctx, "slots");
			if (slots === void 0) return;
			ctx.effect(() => {
				const element = document.createElement("style");
				element.textContent = QUOTE_CSS;
				document.head.appendChild(element);
				return () => {
					element.remove();
				};
			}, "quote-to-chat: stylesheet");
			const QuoteToChatAction = createQuoteToChatAction();
			ctx.effect(() => slots.inject(SLOT, () => slots.register({
				name: SLOT,
				id: ENTRY_ID,
				order: ENTRY_ORDER
			}, QuoteToChatAction)), "quote-to-chat: document action");
			const SourceBridge = createSourceBridge();
			for (const key of SOURCE_RENDERERS) ctx.effect(() => slots.inject(RENDERER_SLOT, () => slots.register({
				name: RENDERER_SLOT,
				key
			}, SourceBridge)), `quote-to-chat: source bridge ${key}`);
		}
		// src/skill-catalog/catalog.ts
		/**
		* Sort views by name so every group reads the same way.
		* @param views - views to sort; the input is left alone.
		* @returns a new name-sorted array.
		*/
		function sortSkillViews(views) {
			return [...views].sort((left, right) => left.name.localeCompare(right.name));
		}
		/**
		* Keep one view per name and path, dropping malformed duplicates.
		* @param views - views to deduplicate.
		* @returns a name-sorted, duplicate-free array.
		*/
		function uniqueSkillViews(views) {
			const seen = /* @__PURE__ */ new Set();
			const kept = [];
			for (const view of views) {
				const key = `${view.name}\u0000${view.path ?? ""}`;
				if (seen.has(key)) continue;
				seen.add(key);
				kept.push(view);
			}
			return sortSkillViews(kept);
		}
		/**
		* Whether one view matches a search query.
		* @param view - the skill to test.
		* @param query - already-trimmed, lower-cased query; empty matches everything.
		* @returns whether the name, description, guidance, or path contains the query.
		*/
		function skillMatchesQuery(view, query) {
			if (query === "") return true;
			return [
				view.name,
				view.description,
				view.whenToUse ?? "",
				view.path ?? "",
				view.rootLabel
			].some((field) => field.toLowerCase().includes(query));
		}
		/**
		* Filter a whole catalog for the search box, preserving section order.
		* @param state - successfully read catalog.
		* @param query - raw query text; surrounding whitespace is ignored.
		* @returns the filtered catalog plus the number of skills it kept.
		*/
		function filterCatalog(state, query) {
			const needle = query.trim().toLowerCase();
			if (needle === "") return {
				state,
				count: countCatalog(state)
			};
			const keep = (views) => views.filter((view) => skillMatchesQuery(view, needle));
			const user = keep(state.user);
			const other = keep(state.other);
			const filtered = {
				user,
				projects: state.projects.map((project) => ({
					...project,
					skills: keep(project.skills)
				})),
				other
			};
			return {
				state: filtered,
				count: countCatalog(filtered)
			};
		}
		/**
		* Count every skill in a catalog.
		* @param state - the catalog.
		* @returns the total across the user, project, and other buckets.
		*/
		function countCatalog(state) {
			return state.user.length + state.other.length + state.projects.reduce((total, project) => total + project.skills.length, 0);
		}
		/**
		* Home-directory roots, where the user-level `.dsh/skills` lives.
		*
		* The Session Remote reports paths but no discovery source, so the only way to
		* keep the familiar "user level versus project level" labels is to recognise
		* the home prefix. A path outside a home directory stays unlabelled instead of
		* being guessed into the wrong layer.
		*/
		const HOME_DSH_SKILLS = /^(?:[A-Za-z]:)?\/(?:(?:Users|home)\/[^/]+|root)\/\.dsh\/skills(?:\/|$)/i;
		/** Home-directory root holding the user-level `.agents/skills`. */
		const HOME_AGENTS_SKILLS = /^(?:[A-Za-z]:)?\/(?:(?:Users|home)\/[^/]+|root)\/\.agents\/skills(?:\/|$)/i;
		/** Any `.dsh/skills` root that is not under the home directory. */
		const PROJECT_DSH_SKILLS = /(?:^|\/)\.dsh\/skills(?:\/|$)/;
		/** Any `.agents/skills` root that is not under the home directory. */
		const PROJECT_AGENTS_SKILLS = /(?:^|\/)\.agents\/skills(?:\/|$)/;
		/**
		* Display label for the discovery root a Session skill's instruction path sits
		* under, using the same labels as the Settings page.
		* @param path - absolute SKILL.md path, when the provider supplied one.
		* @returns the root label, `运行时注册` for a pathless skill, or
		* `自定义目录` for an unknown root.
		*/
		function rootLabelOfSkillPath(path) {
			if (path === void 0 || path === "") return "运行时注册";
			const normalized = path.replace(/\\/g, "/");
			if (HOME_DSH_SKILLS.test(normalized)) return "~/.dsh/skills";
			if (HOME_AGENTS_SKILLS.test(normalized)) return "~/.agents/skills";
			if (PROJECT_DSH_SKILLS.test(normalized)) return ".dsh/skills";
			if (PROJECT_AGENTS_SKILLS.test(normalized)) return ".agents/skills";
			return "自定义目录";
		}
		/**
		* Stamp the Session Remote's entries into the row shape both skill surfaces
		* render, sorted by name and deduplicated by name plus path.
		*
		* A malformed entry is dropped rather than rendered as a nameless row, and a
		* missing invocation flag means the model may use the skill, matching how the
		* Settings page reads absent invocation controls.
		* @param entries - entries as the typed Remote reports them.
		* @returns the name-sorted rows.
		*/
		function sessionSkillViews(entries) {
			const views = [];
			for (const entry of entries) {
				if (entry === null || entry === void 0) continue;
				if (typeof entry.name !== "string" || entry.name === "") continue;
				const path = typeof entry.path === "string" && entry.path !== "" ? entry.path : void 0;
				const whenToUse = typeof entry.whenToUse === "string" && entry.whenToUse !== "" ? entry.whenToUse : void 0;
				views.push({
					name: entry.name,
					description: typeof entry.description === "string" ? entry.description : "",
					...whenToUse === void 0 ? {} : { whenToUse },
					...path === void 0 ? {} : { path },
					source: "session",
					layer: "other",
					rootLabel: rootLabelOfSkillPath(path),
					modelInvocable: entry.modelInvocable !== false,
					userInvocable: true
				});
			}
			return uniqueSkillViews(views);
		}
		/**
		* Filter the Session rows for the tab's search box.
		* @param views - the Session rows.
		* @param query - raw query text; surrounding whitespace is ignored.
		* @returns the matching rows in their existing order.
		*/
		function filterSessionSkillViews(views, query) {
			const needle = query.trim().toLowerCase();
			if (needle === "") return [...views];
			return views.filter((view) => skillMatchesQuery(view, needle));
		}
		/**
		* Display order for the discovery roots the Session tab offers as filter tabs:
		* user roots first, then project roots, then everything the path cannot place.
		*/
		const ROOT_TAB_ORDER = [
			"~/.dsh/skills",
			"~/.agents/skills",
			".dsh/skills",
			".agents/skills",
			"自定义目录",
			"运行时注册"
		];
		/**
		* One filter tab per discovery root present in the list.
		*
		* Known roots keep the order the Settings page teaches, so the tab row does not
		* reshuffle when skills are created or refreshed; an unrecognised root falls
		* after them, alphabetically.
		* @param views - the Session rows.
		* @returns the roots with their counts, `[]` for an empty list.
		*/
		function skillRootTabs(views) {
			const counts = /* @__PURE__ */ new Map();
			for (const view of views) counts.set(view.rootLabel, (counts.get(view.rootLabel) ?? 0) + 1);
			const known = ROOT_TAB_ORDER.filter((root) => counts.has(root));
			const extra = [...counts.keys()].filter((root) => !ROOT_TAB_ORDER.includes(root)).sort((left, right) => left.localeCompare(right));
			return [...known, ...extra].map((root) => ({
				root,
				count: counts.get(root) ?? 0
			}));
		}
		/**
		* Read a successful state out of a route envelope.
		* @param envelope - the parsed response body.
		* @returns the catalog when the envelope is successful.
		* @throws Error carrying the Host failure code and message otherwise.
		*/
		function stateFromEnvelope$1(envelope) {
			if (envelope.ok !== true) {
				const code = typeof envelope.error?.code === "string" ? envelope.error.code : "internal";
				const message = typeof envelope.error?.message === "string" ? envelope.error.message : "技能目录读取失败";
				throw new Error(`${code}: ${message}`);
			}
			return {
				user: Array.isArray(envelope.user) ? envelope.user : [],
				projects: Array.isArray(envelope.projects) ? envelope.projects : [],
				other: Array.isArray(envelope.other) ? envelope.other : []
			};
		}
		// src/skill-catalog/client.ts
		/** Route family shared with the Host half. */
		const ROUTE = "/plugin-skill-catalog";
		/** Skills page copy; the plugin is Chinese-first like its other seats. */
		const COPY$2 = {
			title: "技能",
			description: "用户级技能对所有项目生效；项目级技能只在所属项目的目录里生效。技能名可以直接用 /名称 调用。",
			searchPlaceholder: "搜索名称、描述或路径",
			refresh: "刷新",
			refreshing: "读取中…",
			loading: "正在读取技能目录…",
			userSection: "用户级",
			userHint: "所有项目可用 · ~/.dsh/skills、~/.agents/skills",
			userEmpty: "还没有用户级技能。把技能目录放到 ~/.dsh/skills/<名称>/SKILL.md 或 ~/.agents/skills/<名称>/SKILL.md，所有项目都会看到它。",
			projectSection: "项目级",
			projectHint: "按项目根目录下的 .dsh/skills、.agents/skills 发现",
			projectEmpty: "还没有注册工作区，所以没有项目级技能可列。",
			groupEmpty: "这个项目还没有自己的技能。在项目根目录下新建 .dsh/skills/<名称>/SKILL.md 即可。",
			otherSection: "内置 / 其他",
			otherHint: "不随项目变化：内置目录、自定义目录或运行时注册的技能",
			expandAll: "全部展开",
			collapseAll: "全部收起",
			expand: "展开",
			collapse: "收起",
			noDescription: "（没有描述）",
			whenToUse: "何时用：",
			noMatch: "没有匹配的技能",
			staleFailure: "本次刷新失败，下面仍是上一次读到的结果。",
			retry: "重试"
		};
		/** One request to the Host route on the page's own origin. */
		async function requestState$1(signal) {
			const response = await fetch(new URL(`${ROUTE}/state`, document.baseURI), {
				method: "GET",
				cache: "no-store",
				...signal === void 0 ? {} : { signal }
			});
			const text = await response.text();
			let body;
			try {
				body = text === "" ? void 0 : JSON.parse(text);
			} catch {
				throw new Error(`Host 返回了无法解析的响应（HTTP ${response.status}）`);
			}
			const envelope = body;
			if (envelope === void 0) throw new Error(`Host 没有返回技能目录（HTTP ${response.status}）`);
			if (response.status !== 200 && envelope.ok !== false) throw new Error(`Host 返回了 HTTP ${response.status}`);
			return stateFromEnvelope$1(envelope);
		}
		/**
		* Build the page runtime over the running page.
		* @param _ctx - browser root context; the route is same-origin, so no service is read.
		* @returns the runtime the settings page calls.
		*/
		function createSkillCatalogRuntime(_ctx) {
			return { async load(signal) {
				return await requestState$1(signal);
			} };
		}
		/** Whether an unknown thrown value is the abort of a page-owned request. */
		function isAbortError$1(error) {
			return typeof error === "object" && error !== null && error.name === "AbortError";
		}
		/** Printable text for an unknown thrown value. */
		function errorText$1(error) {
			if (error instanceof Error) return error.message;
			if (typeof error === "string") return error;
			return String(error);
		}
		/** Format one ISO timestamp as a local wall-clock time. */
		function formatTime(iso) {
			if (iso === null) return null;
			const date = new Date(iso);
			if (Number.isNaN(date.getTime())) return null;
			return date.toLocaleTimeString("zh-CN", { hour12: false });
		}
		/** Descriptions longer than this many characters fold to two lines by default. */
		const DESCRIPTION_CLAMP_CHARS = 80;
		/**
		* One skill row: name, source root, invocation limits, description, and path.
		*
		* A long description starts as two clamped lines with a text button; the
		* toggle is a plain text action so rows stay scannable instead of becoming
		* walls of routing prose.
		* @param props - the skill to render.
		* @returns the row element.
		*/
		function SkillRow({ skill }) {
			const [descriptionOpen, setDescriptionOpen] = react.useState(false);
			const description = skill.description === "" ? COPY$2.noDescription : skill.description;
			const foldable = skill.description.length > DESCRIPTION_CLAMP_CHARS;
			return react.createElement("div", { className: "sk-row" }, react.createElement("div", { className: "sk-rowHead" }, react.createElement("span", { className: "sk-name" }, skill.name), react.createElement("span", { className: "sk-chip" }, skill.rootLabel), skill.modelInvocable ? null : react.createElement("span", { className: "sk-chip sk-chip--warn" }, "仅手动调用"), skill.userInvocable ? null : react.createElement("span", { className: "sk-chip sk-chip--warn" }, "仅模型可用")), react.createElement("div", { className: foldable && !descriptionOpen ? "sk-desc sk-desc--clamp" : "sk-desc" }, description), foldable ? react.createElement("button", {
				type: "button",
				className: "sk-descToggle",
				"aria-expanded": descriptionOpen,
				onClick: () => {
					setDescriptionOpen((previous) => !previous);
				}
			}, descriptionOpen ? COPY$2.collapse : COPY$2.expand) : null, skill.whenToUse === void 0 ? null : react.createElement("div", { className: "sk-when" }, COPY$2.whenToUse, skill.whenToUse), skill.path === void 0 ? null : react.createElement("div", {
				className: "sk-path",
				title: skill.path
			}, skill.path));
		}
		/**
		* One list of skills with stable keys.
		* @param props - the rows to render.
		* @returns the list wrapper.
		*/
		function SkillList({ skills }) {
			return react.createElement("div", { className: "sk-list" }, ...skills.map((skill) => react.createElement(SkillRow, {
				key: `${skill.name}\u0000${skill.path ?? ""}\u0000${skill.source}`,
				skill
			})));
		}
		/** How many collapsed skill names a project summary previews. */
		const PREVIEW_NAMES = 3;
		/**
		* One project group: a disclosure header, its root path, and either the full
		* list or a one-line preview of what is inside.
		* @param props - the group, whether it is open, and the toggle.
		* @returns the project card.
		*/
		function ProjectCard({ project, open, onToggle }) {
			const title = project.workspaceTitles.length === 0 ? project.projectRoot : project.workspaceTitles.join("、");
			const preview = project.skills.slice(0, PREVIEW_NAMES).map((skill) => skill.name).join("、");
			const previewText = project.skills.length > PREVIEW_NAMES ? `${preview} 等 ${project.skills.length} 个` : preview;
			const head = project.error !== void 0 ? react.createElement("div", { className: "sk-projectTitle" }, title) : react.createElement("button", {
				type: "button",
				className: "sk-projectToggle",
				"aria-expanded": open,
				onClick: onToggle
			}, react.createElement("span", {
				className: "sk-chevron",
				"aria-hidden": true
			}, open ? "▾" : "▸"), react.createElement("span", { className: "sk-projectTitle" }, title), react.createElement("span", { className: "sk-count" }, String(project.skills.length)));
			return react.createElement("div", { className: "sk-project" }, head, react.createElement("div", { className: "sk-projectPath" }, project.projectRoot), project.error === void 0 ? open ? react.createElement(SkillList, { skills: project.skills }) : react.createElement("div", { className: "sk-projectPreview" }, previewText) : react.createElement("div", {
				className: "sk-status sk-status--error",
				role: "alert"
			}, react.createElement("div", { className: "sk-statusTitle" }, "读取这个项目的技能失败。"), react.createElement("div", { className: "sk-statusPath" }, project.error)));
		}
		/**
		* The page body: header, search toolbar, and the three layer sections.
		* @param props - catalog, search state, and refresh state.
		* @returns the page element.
		*/
		function SkillCatalogPage(props) {
			const { state, query, onQueryChange, onRefresh, refreshing, updatedAt, staleFailure } = props;
			const [openProjects, setOpenProjects] = react.useState(() => {
				const withSkills = state.projects.filter((project) => project.skills.length > 0);
				const only = withSkills.length === 1 ? withSkills[0] : void 0;
				return new Set(only === void 0 ? [] : [only.projectRoot]);
			});
			const filtered = filterCatalog(state, query);
			const shown = filtered.state;
			const projectCount = shown.projects.reduce((total, project) => total + project.skills.length, 0);
			const updated = formatTime(updatedAt);
			const queryActive = query.trim() !== "";
			const nothingFound = queryActive && filtered.count === 0;
			const populatedProjects = shown.projects.filter((project) => project.skills.length > 0 || project.error !== void 0);
			const emptyProjects = queryActive ? [] : shown.projects.filter((project) => project.skills.length === 0 && project.error === void 0);
			const toggleableProjects = populatedProjects.filter((project) => project.error === void 0);
			const allProjectsOpen = toggleableProjects.length > 0 && toggleableProjects.every((project) => openProjects.has(project.projectRoot));
			const isOpen = (project) => queryActive || openProjects.has(project.projectRoot);
			const toggleProject = (projectRoot) => {
				setOpenProjects((previous) => {
					const next = new Set(previous);
					if (next.has(projectRoot)) next.delete(projectRoot);
					else next.add(projectRoot);
					return next;
				});
			};
			const toggleAllProjects = () => {
				setOpenProjects(allProjectsOpen ? /* @__PURE__ */ new Set() : new Set(toggleableProjects.map((project) => project.projectRoot)));
			};
			return react.createElement("div", { className: "sk-page" }, react.createElement("style", null, SKILL_CSS), react.createElement("div", { className: "sk-inner" }, react.createElement("header", { className: "sk-head" }, react.createElement("h1", { className: "sk-title" }, COPY$2.title), react.createElement("p", { className: "sk-desc sk-headDesc" }, COPY$2.description)), react.createElement("div", { className: "sk-toolbar" }, react.createElement("input", {
				className: "sk-search",
				type: "search",
				value: query,
				placeholder: COPY$2.searchPlaceholder,
				"aria-label": COPY$2.searchPlaceholder,
				spellCheck: false,
				onChange: (event) => {
					onQueryChange(event.currentTarget.value);
				}
			}), react.createElement("button", {
				type: "button",
				className: "sk-btn",
				onClick: onRefresh,
				disabled: refreshing
			}, refreshing ? COPY$2.refreshing : COPY$2.refresh), updated === null ? null : react.createElement("span", { className: "sk-updated" }, `更新于 ${updated}`)), staleFailure === null ? null : react.createElement("div", {
				className: "sk-status sk-status--warn",
				role: "status"
			}, react.createElement("div", { className: "sk-statusTitle" }, COPY$2.staleFailure), react.createElement("div", { className: "sk-statusPath" }, staleFailure)), nothingFound ? react.createElement("div", { className: "sk-empty" }, `${COPY$2.noMatch}：${query.trim()}`) : null, react.createElement("section", { className: "sk-section" }, react.createElement("div", { className: "sk-sectionHead" }, react.createElement("h2", { className: "sk-sectionTitle" }, COPY$2.userSection), react.createElement("span", { className: "sk-count" }, String(shown.user.length)), react.createElement("span", { className: "sk-sectionHint" }, COPY$2.userHint)), shown.user.length === 0 ? queryActive ? null : react.createElement("div", { className: "sk-empty" }, COPY$2.userEmpty) : react.createElement(SkillList, { skills: shown.user })), react.createElement("section", { className: "sk-section" }, react.createElement("div", { className: "sk-sectionHead" }, react.createElement("h2", { className: "sk-sectionTitle" }, COPY$2.projectSection), react.createElement("span", { className: "sk-count" }, String(projectCount)), react.createElement("span", { className: "sk-sectionHint" }, COPY$2.projectHint), toggleableProjects.length > 1 && !queryActive ? react.createElement("button", {
				type: "button",
				className: "sk-linkBtn",
				onClick: toggleAllProjects
			}, allProjectsOpen ? COPY$2.collapseAll : COPY$2.expandAll) : null), shown.projects.length === 0 ? react.createElement("div", { className: "sk-empty" }, COPY$2.projectEmpty) : react.createElement("div", { className: "sk-projects" }, ...populatedProjects.map((project) => react.createElement(ProjectCard, {
				key: project.projectRoot,
				project,
				open: isOpen(project),
				onToggle: () => {
					toggleProject(project.projectRoot);
				}
			})), populatedProjects.length === 0 && emptyProjects.length === 0 ? react.createElement("div", { className: "sk-empty" }, COPY$2.groupEmpty) : null, emptyProjects.length === 0 ? null : react.createElement("details", { className: "sk-more" }, react.createElement("summary", { className: "sk-moreSummary" }, `另有 ${emptyProjects.length} 个项目没有项目级技能`), react.createElement("div", { className: "sk-moreList" }, ...emptyProjects.map((project) => react.createElement("div", {
				className: "sk-moreItem",
				key: project.projectRoot
			}, react.createElement("span", { className: "sk-moreTitle" }, project.workspaceTitles.length === 0 ? project.projectRoot : project.workspaceTitles.join("、")), react.createElement("span", { className: "sk-morePath" }, project.projectRoot)))), react.createElement("div", { className: "sk-moreHint" }, COPY$2.groupEmpty)))), shown.other.length === 0 ? null : react.createElement("section", { className: "sk-section" }, react.createElement("div", { className: "sk-sectionHead" }, react.createElement("h2", { className: "sk-sectionTitle" }, COPY$2.otherSection), react.createElement("span", { className: "sk-count" }, String(shown.other.length)), react.createElement("span", { className: "sk-sectionHint" }, COPY$2.otherHint)), react.createElement(SkillList, { skills: shown.other }))));
		}
		/**
		* Build the Settings section body: fetch on mount, refetch on demand, and
		* render the pure page body once a catalog exists.
		* @param runtime - Host and browser capabilities.
		* @returns a slot component rendering the skills page.
		*/
		function createSkillCatalogSettings(runtime) {
			return function SkillCatalogSettings() {
				const [state, setState] = react.useState(null);
				const [failure, setFailure] = react.useState(null);
				const [staleFailure, setStaleFailure] = react.useState(null);
				const [query, setQuery] = react.useState("");
				const [refreshing, setRefreshing] = react.useState(false);
				const [updatedAt, setUpdatedAt] = react.useState(null);
				const inFlight = react.useRef(null);
				const hasData = react.useRef(false);
				const read = react.useCallback(async () => {
					inFlight.current?.abort();
					const controller = new AbortController();
					inFlight.current = controller;
					setRefreshing(true);
					try {
						const next = await runtime.load(controller.signal);
						if (controller.signal.aborted) return;
						hasData.current = true;
						setState(next);
						setFailure(null);
						setStaleFailure(null);
						setUpdatedAt((/* @__PURE__ */ new Date()).toISOString());
					} catch (error) {
						if (isAbortError$1(error)) return;
						const message = `技能目录读取失败：${errorText$1(error)}`;
						if (hasData.current) setStaleFailure(message);
						else setFailure(message);
					} finally {
						if (inFlight.current === controller) {
							inFlight.current = null;
							setRefreshing(false);
						}
					}
				}, []);
				react.useEffect(() => {
					read();
					return () => {
						inFlight.current?.abort();
					};
				}, [read]);
				if (state === null) return react.createElement("div", { className: "sk-page" }, react.createElement("style", null, SKILL_CSS), react.createElement("div", { className: "sk-inner" }, react.createElement("header", { className: "sk-head" }, react.createElement("h1", { className: "sk-title" }, COPY$2.title), react.createElement("p", { className: "sk-desc sk-headDesc" }, COPY$2.description)), failure === null ? react.createElement("div", {
					className: "sk-loading",
					role: "status"
				}, COPY$2.loading) : react.createElement("div", {
					className: "sk-status sk-status--error",
					role: "alert"
				}, react.createElement("div", { className: "sk-statusTitle" }, failure), react.createElement("div", { className: "sk-statusActions" }, react.createElement("button", {
					type: "button",
					className: "sk-btn",
					onClick: () => {
						read();
					}
				}, COPY$2.retry)))));
				return react.createElement(SkillCatalogPage, {
					state,
					query,
					onQueryChange: setQuery,
					onRefresh: () => {
						read();
					},
					refreshing,
					updatedAt,
					staleFailure
				});
			};
		}
		/** Component-local stylesheet; every color is a Harness theme token. */
		const SKILL_CSS = `
.sk-page { box-sizing: border-box; padding: 2px 0 28px; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.55; font-family: inherit; }
.sk-page * { box-sizing: border-box; }
.sk-inner { display: flex; flex-direction: column; gap: 16px; max-width: 720px; }
.sk-head { display: flex; flex-direction: column; gap: 4px; }
.sk-title { margin: 0; font-size: 15px; font-weight: 600; line-height: 1.4; }
.sk-desc { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.sk-toolbar { display: flex; align-items: center; gap: 8px; }
.sk-search { flex: 1; min-width: 0; height: 32px; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; }
.sk-search::placeholder { color: var(--dsw-alias-label-secondary); opacity: 0.7; }
.sk-search:focus-visible { outline: none; border-color: var(--dsw-alias-brand-primary); }
.sk-btn { flex: none; height: 32px; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; cursor: pointer; white-space: nowrap; }
.sk-btn:hover:not(:disabled) { border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); }
.sk-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.sk-btn:disabled { cursor: default; opacity: 0.5; }
.sk-updated { flex: none; color: var(--dsw-alias-label-secondary); font-size: 11px; white-space: nowrap; }
.sk-section { display: flex; flex-direction: column; gap: 8px; }
.sk-sectionHead { display: flex; align-items: baseline; flex-wrap: wrap; gap: 8px; }
.sk-sectionTitle { margin: 0; font-size: 13px; font-weight: 600; }
.sk-count { flex: none; min-width: 20px; padding: 0 6px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 11px; text-align: center; }
.sk-sectionHint { color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
.sk-linkBtn { flex: none; margin-left: auto; padding: 0; border: 0; background: none; color: var(--dsw-alias-brand-primary); font: inherit; font-size: 12px; cursor: pointer; }
.sk-linkBtn:hover { text-decoration: underline; text-underline-offset: 2px; }
.sk-linkBtn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; border-radius: 4px; }
.sk-list { border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); overflow: hidden; }
.sk-row { display: flex; flex-direction: column; gap: 2px; padding: 10px 12px; }
.sk-row + .sk-row { border-top: 0.5px solid var(--dsw-alias-border-l1); }
.sk-rowHead { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.sk-name { font-size: 14.5px; font-weight: 600; line-height: 1.35; }
.sk-chip { flex: none; padding: 0 6px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 999px; color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 10.5px; line-height: 16px; }
.sk-chip--warn { border-color: var(--dsw-alias-state-warn-primary); color: var(--dsw-alias-state-warn-primary); font-family: inherit; }
.sk-desc { color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.sk-desc--clamp { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
.sk-descToggle { align-self: flex-start; padding: 0; border: 0; background: none; color: var(--dsw-alias-brand-primary); font: inherit; font-size: 11.5px; line-height: 1.4; cursor: pointer; }
.sk-descToggle:hover { text-decoration: underline; text-underline-offset: 2px; }
.sk-descToggle:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; border-radius: 4px; }
.sk-when { color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
.sk-path { color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; overflow-wrap: anywhere; }
.sk-projects { display: flex; flex-direction: column; gap: 10px; }
.sk-project { display: flex; flex-direction: column; gap: 8px; padding: 12px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); }
.sk-projectToggle { display: flex; align-items: center; gap: 6px; width: 100%; padding: 0; margin: 0; border: 0; background: none; color: var(--dsw-alias-label-primary); font: inherit; text-align: left; cursor: pointer; }
.sk-projectToggle:hover .sk-projectTitle { text-decoration: underline; text-underline-offset: 2px; }
.sk-projectToggle:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; border-radius: 4px; }
.sk-chevron { flex: none; width: 10px; color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1; }
.sk-projectTitle { font-size: 14.5px; font-weight: 600; line-height: 1.35; }
.sk-projectPreview { color: var(--dsw-alias-label-secondary); font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sk-projectPath { color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; overflow-wrap: anywhere; }
.sk-more { padding: 8px 12px; border: 0.5px dashed var(--dsw-alias-border-l1); border-radius: 10px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.sk-moreSummary { cursor: pointer; }
.sk-moreSummary:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.sk-more[open] .sk-moreSummary { margin-bottom: 6px; }
.sk-moreList { display: flex; flex-direction: column; gap: 2px; padding: 2px 0 6px; }
.sk-moreItem { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; }
.sk-moreTitle { color: var(--dsw-alias-label-primary); font-size: 12px; }
.sk-morePath { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; overflow-wrap: anywhere; }
.sk-moreHint { font-size: 11.5px; }
.sk-empty { padding: 12px; border: 0.5px dashed var(--dsw-alias-border-l1); border-radius: 10px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.sk-loading { color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.sk-status { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); font-size: 12px; }
.sk-statusTitle { font-weight: 500; }
.sk-status--warn { border-color: var(--dsw-alias-state-warn-primary); }
.sk-status--warn .sk-statusTitle { color: var(--dsw-alias-state-warn-primary); }
.sk-status--error { border-color: var(--dsw-alias-state-error-primary); }
.sk-status--error .sk-statusTitle { color: var(--dsw-alias-state-error-primary); }
.sk-statusPath { color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; overflow-wrap: anywhere; }
.sk-statusActions { display: flex; gap: 8px; padding-top: 2px; }

/* 触屏：搜索框与按钮抬到 32px 以上，搜索框字号 16px（低于它 iOS 聚焦时会放大整页），行内边距留出手指的空间。 */
@media (hover: none), (pointer: coarse) {
  .sk-search { height: 36px; font-size: 16px; }
  .sk-btn, .sk-linkBtn, .sk-descToggle, .sk-rootTab, .sk-projectToggle { min-height: 32px; }
  .sk-row { padding: 12px; }
  .sk-project { padding: 14px; }
}
`;
		// src/skill-catalog/session-tab.ts
		/** Copy for the Session skills tab; the plugin is Chinese-first like its other seats. */
		const COPY$1 = {
			title: "生效技能",
			description: "当前会话的 Agent 预设与工作目录下可用的技能；技能名可以直接用 /名称 调用。",
			searchPlaceholder: "搜索名称、描述或路径",
			refresh: "刷新",
			refreshing: "读取中…",
			loading: "正在读取当前会话的技能…",
			section: "本会话可见",
			sectionHint: "按当前会话的工作目录与 Agent 预设筛选；只列用户可调用的技能",
			allRoots: "全部",
			rootTabsLabel: "按来源路径筛选",
			rootNoMatch: "这个路径下没有匹配的技能",
			empty: "当前会话没有可用的技能。把技能目录放到 ~/.dsh/skills/<名称>/SKILL.md 或当前项目的 .dsh/skills/<名称>/SKILL.md，然后刷新。",
			noMatch: "没有匹配的技能",
			staleFailure: "本次刷新失败，下面仍是上一次读到的结果。",
			retry: "重试",
			failurePrefix: "技能读取失败：",
			updatedPrefix: "更新于 "
		};
		/**
		* Build the runtime over the running page.
		*
		* The service is resolved per call rather than captured, so a composition
		* without `remote.skills` reports that plainly instead of failing at apply time.
		* @param ctx - the browser context that injected `remote.skills`.
		* @returns the runtime the tab component calls.
		*/
		function createSessionSkillRuntime(ctx) {
			return { async list(sessionId, signal) {
				const remote = lookup$1(ctx, "remote:skills");
				if (remote === void 0) throw new Error("技能服务不可用：当前组合没有挂载 remote.skills");
				const result = await remote.list({ sessionId }, signal);
				if (!result.ok) {
					const code = typeof result.error?.code === "string" ? result.error.code : "internal";
					const message = typeof result.error?.message === "string" ? result.error.message : "技能读取失败";
					throw new Error(`${code}: ${message}`);
				}
				const skills = result.value?.skills;
				return Array.isArray(skills) ? skills : [];
			} };
		}
		/** The page header, shared by the loaded, loading, and failed states. */
		function pageHead() {
			return react.createElement("header", { className: "sk-head" }, react.createElement("h1", { className: "sk-title" }, COPY$1.title), react.createElement("p", { className: "sk-desc sk-headDesc" }, COPY$1.description));
		}
		/** The two stylesheets one tab mount owns: the shared rows and the tab frame. */
		function styles() {
			return [react.createElement("style", { key: "rows" }, SKILL_CSS), react.createElement("style", { key: "tab" }, TAB_CSS)];
		}
		/**
		* One discovery-root filter tab: `全部` first, then one cell per root present in
		* the Session, each carrying its post-search count.
		* @param tabs - the roots present in the Session, in display order.
		* @param matchingByRoot - post-search count per root.
		* @param totalMatching - post-search count across every root.
		* @param activeRoot - selected root, or `null` for `全部`.
		* @param onSelect - switches the filter.
		* @returns the tab row.
		*/
		function rootTabRow(tabs, matchingByRoot, totalMatching, activeRoot, onSelect) {
			return react.createElement("div", {
				className: "sk-rootTabs",
				role: "group",
				"aria-label": COPY$1.rootTabsLabel
			}, react.createElement("button", {
				key: "all",
				type: "button",
				className: "sk-rootTab",
				"data-active": activeRoot === null ? "true" : "false",
				"aria-pressed": activeRoot === null,
				onClick: () => {
					onSelect(null);
				}
			}, COPY$1.allRoots, react.createElement("span", { className: "sk-rootTabCount" }, String(totalMatching))), ...tabs.map((tab) => react.createElement("button", {
				key: tab.root,
				type: "button",
				className: "sk-rootTab",
				title: tab.root,
				"data-active": activeRoot === tab.root ? "true" : "false",
				"aria-pressed": activeRoot === tab.root,
				onClick: () => {
					onSelect(tab.root);
				}
			}, tab.root, react.createElement("span", { className: "sk-rootTabCount" }, String(matchingByRoot.get(tab.root) ?? 0)))));
		}
		/**
		* The loaded body: header, search toolbar, the identity filters, the session's
		* skill list, and the Session identity in the footer.
		* @param props - the loaded catalog, search/root state, and refresh state.
		* @returns the tab element.
		*/
		function SessionSkillsPage(props) {
			const { sessionId, skills, query, onQueryChange, rootFilter, onRootFilterChange, onRefresh, refreshing, updatedAt, staleFailure } = props;
			const queried = filterSessionSkillViews(skills, query);
			const tabs = skillRootTabs(skills);
			const activeRoot = rootFilter !== null && tabs.some((tab) => tab.root === rootFilter) ? rootFilter : null;
			const matchingByRoot = /* @__PURE__ */ new Map();
			for (const view of queried) matchingByRoot.set(view.rootLabel, (matchingByRoot.get(view.rootLabel) ?? 0) + 1);
			const visible = activeRoot === null ? queried : queried.filter((view) => view.rootLabel === activeRoot);
			const updated = formatTime(updatedAt);
			const queryActive = query.trim() !== "";
			const sectionBody = skills.length === 0 ? queryActive ? null : react.createElement("div", { className: "sk-empty" }, COPY$1.empty) : react.createElement(react.Fragment, null, rootTabRow(tabs, matchingByRoot, queried.length, activeRoot, onRootFilterChange), visible.length > 0 ? react.createElement(SkillList, { skills: visible }) : queried.length === 0 ? null : react.createElement("div", { className: "sk-empty" }, queryActive ? `${COPY$1.rootNoMatch}：${query.trim()}` : COPY$1.rootNoMatch));
			return react.createElement("div", { className: "sk-page sk-sessionPage" }, ...styles(), react.createElement("div", { className: "sk-inner" }, pageHead(), react.createElement("div", { className: "sk-toolbar" }, react.createElement("input", {
				className: "sk-search",
				type: "search",
				value: query,
				placeholder: COPY$1.searchPlaceholder,
				"aria-label": COPY$1.searchPlaceholder,
				spellCheck: false,
				onChange: (event) => {
					onQueryChange(event.currentTarget.value);
				}
			}), react.createElement("button", {
				type: "button",
				className: "sk-btn",
				onClick: onRefresh,
				disabled: refreshing
			}, refreshing ? COPY$1.refreshing : COPY$1.refresh), updated === null ? null : react.createElement("span", { className: "sk-updated" }, COPY$1.updatedPrefix + updated)), staleFailure === null ? null : react.createElement("div", {
				className: "sk-status sk-status--warn",
				role: "status"
			}, react.createElement("div", { className: "sk-statusTitle" }, COPY$1.staleFailure), react.createElement("div", { className: "sk-statusPath" }, staleFailure)), queryActive && queried.length === 0 ? react.createElement("div", { className: "sk-empty" }, `${COPY$1.noMatch}：${query.trim()}`) : null, react.createElement("section", { className: "sk-section" }, react.createElement("div", { className: "sk-sectionHead" }, react.createElement("h2", { className: "sk-sectionTitle" }, COPY$1.section), react.createElement("span", { className: "sk-count" }, String(visible.length)), react.createElement("span", { className: "sk-sectionHint" }, COPY$1.sectionHint)), sectionBody), react.createElement("div", { className: "sk-sessionFoot" }, `会话 ${sessionId} · 共 ${skills.length} 个技能`)));
		}
		/**
		* Build the Conversation tab body: fetch on mount and on Session switch,
		* refetch on demand, and render the pure page once the Remote has answered.
		* @param runtime - the Host Remote and the page's lifetime helpers.
		* @returns the registered View component.
		*/
		function createSessionSkillsTab(runtime) {
			function SessionSkillsTab(props) {
				const { sessionId } = props;
				const [state, setState] = react.useState(null);
				const [failure, setFailure] = react.useState(null);
				const [staleFailure, setStaleFailure] = react.useState(null);
				const [query, setQuery] = react.useState("");
				const [rootFilter, setRootFilter] = react.useState(null);
				const [refreshing, setRefreshing] = react.useState(false);
				const [updatedAt, setUpdatedAt] = react.useState(null);
				const inFlight = react.useRef(null);
				const hasData = react.useRef(false);
				const read = react.useCallback(async () => {
					inFlight.current?.abort();
					const controller = new AbortController();
					inFlight.current = controller;
					setRefreshing(true);
					try {
						const entries = await runtime.list(sessionId, controller.signal);
						if (controller.signal.aborted) return;
						hasData.current = true;
						setState(sessionSkillViews(entries));
						setFailure(null);
						setStaleFailure(null);
						setUpdatedAt((/* @__PURE__ */ new Date()).toISOString());
					} catch (error) {
						if (controller.signal.aborted || isAbortError$1(error)) return;
						const message = COPY$1.failurePrefix + errorText$5(error);
						if (hasData.current) setStaleFailure(message);
						else setFailure(message);
					} finally {
						if (inFlight.current === controller) {
							inFlight.current = null;
							setRefreshing(false);
						}
					}
				}, [runtime, sessionId]);
				react.useEffect(() => {
					hasData.current = false;
					setState(null);
					setFailure(null);
					setStaleFailure(null);
					setUpdatedAt(null);
					setQuery("");
					setRootFilter(null);
					read();
					return () => {
						inFlight.current?.abort();
					};
				}, [read]);
				if (state === null) return react.createElement("div", { className: "sk-page sk-sessionPage" }, ...styles(), react.createElement("div", { className: "sk-inner" }, pageHead(), failure === null ? react.createElement("div", {
					className: "sk-loading",
					role: "status"
				}, COPY$1.loading) : react.createElement("div", {
					className: "sk-status sk-status--error",
					role: "alert"
				}, react.createElement("div", { className: "sk-statusTitle" }, failure), react.createElement("div", { className: "sk-statusActions" }, react.createElement("button", {
					type: "button",
					className: "sk-btn",
					onClick: () => {
						read();
					}
				}, COPY$1.retry)))));
				return react.createElement(SessionSkillsPage, {
					sessionId,
					skills: state,
					query,
					onQueryChange: setQuery,
					rootFilter,
					onRootFilterChange: setRootFilter,
					onRefresh: () => {
						read();
					},
					refreshing,
					updatedAt,
					staleFailure
				});
			}
			return SessionSkillsTab;
		}
		/** Tab-frame rules on top of the shared Skills sheet. */
		const TAB_CSS = `
.sk-sessionPage { padding: 24px 28px 32px; }
.sk-sessionPage .sk-inner { max-width: 780px; }
.sk-rootTabs { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.sk-rootTab { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 999px; background: none; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; line-height: 1.5; cursor: pointer; }
.sk-rootTab:hover { border-color: var(--dsw-alias-border-l2); color: var(--dsw-alias-label-primary); }
.sk-rootTab:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.sk-rootTab[data-active="true"] { border-color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.sk-rootTabCount { color: var(--dsw-alias-label-secondary); font-size: 11px; }
.sk-rootTab[data-active="true"] .sk-rootTabCount { color: var(--dsw-alias-brand-primary); }
.sk-sessionFoot { color: var(--dsw-alias-label-secondary); font-size: 12px; word-break: break-all; }

/* 手机上页签内容贴边显示，工具栏换行，更新时间单独一行。 */
@media (max-width: 600px) {
  .sk-sessionPage { padding: 16px 16px calc(20px + env(safe-area-inset-bottom)); }
  .sk-sessionPage .sk-toolbar { flex-wrap: wrap; }
  .sk-sessionPage .sk-updated { flex-basis: 100%; }
}
`;
		// src/usage-stats/model.ts
		/**
		* Usage statistics vocabulary shared by both halves of the Settings → 用量统计
		* page, plus every pure rule the numbers depend on.
		*
		* The Host half feeds Session log events through {@link SessionSummarizer},
		* which folds one log into sparse 15-minute UTC buckets. Fifteen minutes is the
		* finest granularity any IANA zone offset needs (+05:45, +08:45, …), so the
		* cached buckets never depend on a time zone: {@link aggregateUsage} re-bins
		* them into the viewer's local days and hours at query time.
		*
		* The browser half reads the {@link UsageReport} and derives the heat map from
		* it with {@link buildCalendar}, {@link quartileCuts}, and
		* {@link seriesHighlights} — all here, so every counting rule has one home and
		* one test file.
		*
		* Nothing here touches Node or the DOM.
		*
		* @module dsh-session-map/usage-stats/model
		*/
		/** Route family shared by both halves. */
		const USAGE_STATS_ROUTE = "/plugin-usage-stats";
		/** Narrow an unknown value to a plain record. */
		function asRecord(value) {
			return typeof value === "object" && value !== null && !Array.isArray(value) ? value : void 0;
		}
		/** A finite number, or zero. */
		function num(value) {
			return typeof value === "number" && Number.isFinite(value) ? value : 0;
		}
		/** A non-empty string, or undefined. */
		function str(value) {
			return typeof value === "string" && value !== "" ? value : void 0;
		}
		/** Epoch day number of a `YYYY-MM-DD` date (UTC arithmetic, no zone). */
		function dayNumber(date) {
			const [y, m, d] = date.split("-").map(Number);
			return Math.floor(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1) / 864e5);
		}
		/** `YYYY-MM-DD` of an epoch day number. */
		function dateOfDay(day) {
			return (/* @__PURE__ */ new Date(day * 864e5)).toISOString().slice(0, 10);
		}
		/**
		* Shift a calendar date by whole days.
		* @param date - `YYYY-MM-DD`.
		* @param days - signed offset.
		* @returns the shifted date.
		*/
		function addDays(date, days) {
			return dateOfDay(dayNumber(date) + days);
		}
		/**
		* Weekday of a date, Monday first.
		* @param date - `YYYY-MM-DD`.
		* @returns 0 for Monday through 6 for Sunday.
		*/
		function mondayIndex(date) {
			return ((dayNumber(date) + 3) % 7 + 7) % 7;
		}
		/**
		* Value of one metric for one day.
		* @param metrics - one origin's daily numbers.
		* @param metric - selected metric.
		* @returns the value.
		*/
		function metricValue(metrics, metric) {
			switch (metric) {
				case "lines": return metrics.added + metrics.removed;
				case "tokens": return metrics.tokens;
				case "turns": return metrics.turns;
				case "time": return metrics.activeMs;
			}
		}
		/**
		* Day values for one metric and origin.
		* @param daily - the report's active days.
		* @param origin - origin filter.
		* @param metric - selected metric.
		* @returns values by date; days with a zero value are omitted.
		*/
		function daySeries(daily, origin, metric) {
			const series = /* @__PURE__ */ new Map();
			for (const day of daily) {
				const parts = origin === "all" ? [day.root, day.subagent] : [day[origin]];
				let value = 0;
				let added = 0;
				let removed = 0;
				for (const part of parts) {
					value += metricValue(part, metric);
					added += part.added;
					removed += part.removed;
				}
				if (value > 0) series.set(day.date, {
					value,
					added,
					removed
				});
			}
			return series;
		}
		/**
		* Lay a date range out as GitHub-style week columns, Monday first.
		* @param start - first date of the range.
		* @param end - last date of the range (today).
		* @returns week columns and month labels.
		*/
		function buildCalendar(start, end) {
			const first = addDays(start, -mondayIndex(start));
			const weeks = [];
			const months = [];
			const label = (column, date) => {
				const [year, month] = date.split("-").map(Number);
				months.push({
					column,
					month: month ?? 1,
					year: year ?? 1970
				});
			};
			for (let monday = first, column = 0; monday <= end; monday = addDays(monday, 7), column += 1) {
				const week = [];
				for (let offset = 0; offset < 7; offset += 1) {
					const date = addDays(monday, offset);
					if (date > end) {
						week.push(null);
						continue;
					}
					const inRange = date >= start;
					week.push({
						date,
						inRange
					});
					if (inRange && date.endsWith("-01") && date !== start) label(column, date);
				}
				weeks.push(week);
			}
			const next = months[0];
			if (next === void 0 || next.column >= 3) months.unshift({
				column: 0,
				month: Number(start.slice(5, 7)),
				year: Number(start.slice(0, 4))
			});
			return {
				weeks,
				months
			};
		}
		/**
		* Quartile cut points of the non-zero values (GitHub's contribution scale).
		* The distribution is heavily skewed — one bulk-write day can be a hundred
		* times a quiet one — so a linear scale would paint almost every day pale.
		* @param values - day values.
		* @returns three ascending cut points; empty when every value is zero.
		*/
		function quartileCuts(values) {
			const sorted = [...values].filter((value) => value > 0).sort((left, right) => left - right);
			if (sorted.length === 0) return [];
			const at = (p) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1))] ?? 0;
			return [
				at(.25),
				at(.5),
				at(.75)
			];
		}
		/**
		* Shade level of one value.
		* @param value - day value.
		* @param cuts - from {@link quartileCuts}.
		* @param max - largest value; it always gets the darkest shade.
		* @returns 0 (empty) through 4.
		*/
		function levelOf(value, cuts, max) {
			if (value <= 0) return 0;
			if (value >= max) return 4;
			let level = 1;
			for (const cut of cuts) if (value > cut) level += 1;
			return Math.min(level, 4);
		}
		/**
		* Busiest month and day, longest streak, and current streak of one series.
		* @param series - values by date (zero days omitted).
		* @param start - range start.
		* @param end - range end (today).
		* @returns the highlights.
		*/
		function seriesHighlights(series, start, end) {
			const monthTotals = /* @__PURE__ */ new Map();
			let topDay = null;
			for (const [date, day] of series) {
				if (date < start || date > end) continue;
				const month = date.slice(0, 7);
				monthTotals.set(month, (monthTotals.get(month) ?? 0) + day.value);
				if (topDay === null || day.value > topDay.value || day.value === topDay.value && date > topDay.date) topDay = {
					date,
					value: day.value
				};
			}
			let topMonth = null;
			for (const [month, value] of monthTotals) if (topMonth === null || value > topMonth.value || value === topMonth.value && month > topMonth.month) topMonth = {
				month,
				value
			};
			let longest = null;
			let runStart;
			let runLength = 0;
			for (let date = start; date <= end; date = addDays(date, 1)) if (series.has(date)) {
				if (runLength === 0) runStart = date;
				runLength += 1;
				if (longest === null || runLength > longest.length) longest = {
					length: runLength,
					from: runStart ?? date,
					to: date
				};
			} else runLength = 0;
			const endsToday = series.has(end);
			let length = 0;
			for (let date = endsToday ? end : addDays(end, -1); date >= start && series.has(date); date = addDays(date, -1)) length += 1;
			return {
				topMonth,
				topDay,
				longest,
				current: {
					length,
					endsToday
				}
			};
		}
		/**
		* Validate one envelope and unwrap it.
		* @param envelope - parsed Host answer.
		* @returns the page state.
		* @throws when the Host reported a failure or answered an unknown shape.
		*/
		function stateFromEnvelope(envelope) {
			const value = asRecord(envelope);
			if (value === void 0) throw new Error("Host 返回了无法识别的统计数据");
			if (value.ok === false) {
				const error = asRecord(value.error);
				throw new Error(str(error?.message) ?? "统计读取失败");
			}
			if (value.ok !== true || value.version !== 1) throw new Error("Host 的统计接口版本与页面不一致，请重启 DSH 后刷新页面");
			if (value.status === "scanning") {
				const progress = asRecord(value.progress);
				return {
					status: "scanning",
					progress: {
						done: num(progress?.done),
						total: num(progress?.total)
					}
				};
			}
			const report = asRecord(value.report);
			if (value.status !== "ready" || report === void 0 || !Array.isArray(report.daily)) throw new Error("Host 返回了无法识别的统计数据");
			return {
				status: "ready",
				refreshing: value.refreshing === true,
				scannedAt: str(value.scannedAt) ?? (/* @__PURE__ */ new Date(0)).toISOString(),
				report,
				skipped: Array.isArray(value.skipped) ? value.skipped : []
			};
		}
		// src/usage-stats/css.ts
		/**
		* Component-local stylesheet of the usage statistics page. Every color is a
		* Harness theme token or a `color-mix` of tokens, so light and dark themes
		* follow without a second palette. Layout uses auto-fit grids instead of
		* media queries because the Settings content width is not the viewport width.
		*
		* @module dsh-session-map/usage-stats/css
		*/
		/** Heat-map shade of one level, mixed over the card surface. */
		const heat = (percent) => `color-mix(in srgb, var(--dsw-alias-state-success-primary) ${String(percent)}%, var(--dsw-alias-bg-layer-1))`;
		/** The page stylesheet, prefixed `us-`. */
		const USAGE_CSS = `
.us-page { box-sizing: border-box; padding: 2px 0 28px; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.55; font-family: inherit; }
.us-page * { box-sizing: border-box; }
.us-dim { display: flex; flex-direction: column; gap: 14px; opacity: 0.55; transition: opacity 0.2s ease; }
.us-inner { display: flex; flex-direction: column; gap: 14px; max-width: 760px; }
.us-head { display: flex; flex-direction: column; gap: 4px; }
.us-title { margin: 0; font-size: 15px; font-weight: 600; line-height: 1.4; }
.us-desc { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.us-toolbar { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.us-toolbarEnd { display: flex; align-items: center; gap: 8px; margin-left: auto; }
.us-meta { color: var(--dsw-alias-label-secondary); font-size: 11.5px; white-space: nowrap; }
.us-seg { display: inline-flex; flex: none; padding: 2px; border-radius: 8px; background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent); }
.us-seg--plain { background: none; padding: 0; gap: 2px; }
.us-segBtn { height: 26px; padding: 0 12px; border: 0; border-radius: 6px; background: none; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12.5px; cursor: pointer; white-space: nowrap; }
.us-seg--plain .us-segBtn { height: 24px; padding: 0 10px; font-size: 12px; }
.us-segBtn:hover { color: var(--dsw-alias-label-primary); }
.us-segBtn[aria-pressed=true], .us-segBtn[aria-selected=true] { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-weight: 600; box-shadow: 0 0 0 0.5px var(--dsw-alias-border-l2), 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent); }
.us-seg--plain .us-segBtn[aria-pressed=true] { background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent); box-shadow: none; }
.us-segBtn:focus-visible, .us-btn:focus-visible, .us-select:focus-visible, .us-metric:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.us-select, .us-btn { flex: none; height: 30px; padding: 0 10px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; cursor: pointer; white-space: nowrap; }
.us-btn:hover:not(:disabled), .us-select:hover { border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); }
.us-btn:disabled { cursor: default; opacity: 0.5; }
.us-card { position: relative; display: flex; flex-direction: column; gap: 12px; padding: 14px 16px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); min-width: 0; }
.us-cardHead { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 8px; }
.us-cardTitle { margin: 0; font-size: 13px; font-weight: 600; }
.us-cardHint { margin-left: auto; color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
.us-heatHead { display: flex; align-items: flex-start; flex-wrap: wrap; gap: 8px; }
.us-heatTotals { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.us-metric { align-self: flex-start; margin-left: -4px; padding: 0 2px; height: 22px; border: 0; border-radius: 6px; background: none; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12.5px; cursor: pointer; }
.us-metric:hover { color: var(--dsw-alias-label-primary); }
.us-bigRow { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 10px; }
.us-big { font-size: 26px; font-weight: 600; line-height: 1.2; font-variant-numeric: tabular-nums; }
.us-num { font-variant-numeric: tabular-nums; }
.us-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; font-variant-numeric: tabular-nums; }
.us-add { color: var(--dsw-alias-state-success-primary); }
.us-del { color: var(--dsw-alias-state-error-primary); }
.us-muted { color: var(--dsw-alias-label-secondary); }
.us-originSeg { margin-left: auto; }
/* A scroll container clips everything past its padding box, including the hover outline
   (1.5px + 0.5px offset): a 3px gutter, cancelled by an equal negative margin, gives the
   edge cells' outline room without moving the grid. */
.us-heatScroll { overflow-x: auto; overflow-y: hidden; padding: 3px; margin: -3px; }
.us-heatGrid { display: grid; grid-template-columns: 24px minmax(0, 1fr); row-gap: 4px; }
.us-months, .us-cells { display: grid; grid-template-columns: repeat(var(--us-weeks), minmax(0, 1fr)); column-gap: 2px; }
.us-months { grid-column: 2; grid-row: 1; height: 16px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 16px; }
.us-month { min-width: 0; white-space: nowrap; overflow: visible; }
.us-corner, .us-weekdays { position: sticky; left: 0; z-index: 1; grid-column: 1; background: var(--dsw-alias-bg-layer-1); }
.us-corner { grid-row: 1; }
.us-weekdays { display: grid; grid-template-rows: repeat(7, 1fr); row-gap: 2px; padding-right: 6px; color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 1; }
.us-weekdays span { display: flex; align-items: center; white-space: nowrap; }
.us-cells { grid-column: 2; grid-template-rows: repeat(7, auto); grid-auto-flow: column; row-gap: 2px; }
.us-cell { aspect-ratio: 1 / 1; border-radius: 2px; background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent); }
.us-cell--void { background: none; }
.us-cell--1 { background: ${heat(28)}; }
.us-cell--2 { background: ${heat(50)}; }
.us-cell--3 { background: ${heat(75)}; }
.us-cell--4 { background: var(--dsw-alias-state-success-primary); }
.us-cell--hover { position: relative; z-index: 2; outline: 1.5px solid var(--dsw-alias-label-primary); outline-offset: 0.5px; }
.us-tip { position: absolute; z-index: 3; padding: 6px 9px; border-radius: 7px; background: var(--dsw-alias-label-primary); color: var(--dsw-alias-bg-base); font-size: 11.5px; line-height: 1.45; white-space: nowrap; pointer-events: none; transform: translate(-50%, calc(-100% - 8px)); box-shadow: 0 4px 14px color-mix(in srgb, var(--dsw-alias-label-primary) 25%, transparent); }
.us-tipValue { font-weight: 600; font-variant-numeric: tabular-nums; }
.us-tipSub { opacity: 0.75; font-variant-numeric: tabular-nums; }
.us-highlights { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px 16px; padding-top: 12px; border-top: 0.5px solid var(--dsw-alias-border-l1); }
.us-hl { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.us-label { color: var(--dsw-alias-label-secondary); font-size: 12px; }
.us-hlValue { font-size: 16px; font-weight: 600; font-variant-numeric: tabular-nums; }
.us-sub { color: var(--dsw-alias-label-secondary); font-size: 11.5px; font-variant-numeric: tabular-nums; }
.us-heatFoot { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 16px; color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
.us-legend { display: inline-flex; align-items: center; gap: 3px; }
.us-legend .us-cell { width: 10px; }
.us-legend span:first-child { margin-right: 3px; }
.us-legend span:last-child { margin-left: 3px; }
.us-footNote { margin-left: auto; }
.us-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px; }
.us-kpi { display: flex; flex-direction: column; gap: 1px; padding: 11px 14px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); min-width: 0; }
.us-kpiValue { font-size: 20px; font-weight: 600; line-height: 1.3; font-variant-numeric: tabular-nums; }
.us-hours { display: grid; grid-template-columns: repeat(24, minmax(0, 1fr)); align-items: end; gap: 4px; height: 76px; }
.us-bar { min-height: 2px; border-radius: 3px 3px 0 0; background: ${heat(45)}; }
.us-bar--peak { background: var(--dsw-alias-state-success-primary); }
.us-hourAxis { display: grid; grid-template-columns: repeat(24, minmax(0, 1fr)); gap: 4px; margin-top: -6px; color: var(--dsw-alias-label-secondary); font-size: 10.5px; text-align: center; }
.us-tables { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 12px; align-items: start; }
.us-wide { grid-column: 1 / -1; }
.us-tableCard { padding: 0; gap: 0; overflow: hidden; }
.us-tableCard .us-cardHead { padding: 12px 14px 10px; }
.us-tableScroll { overflow-x: auto; }
.us-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.us-table th { padding: 6px 10px; border-top: 0.5px solid var(--dsw-alias-border-l1); border-bottom: 0.5px solid var(--dsw-alias-border-l1); background: color-mix(in srgb, var(--dsw-alias-label-primary) 3%, transparent); color: var(--dsw-alias-label-secondary); font-size: 11.5px; font-weight: 400; text-align: left; white-space: nowrap; }
.us-table td { padding: 7px 10px; border-bottom: 0.5px solid var(--dsw-alias-border-l1); white-space: nowrap; }
.us-table tr:last-child td { border-bottom: 0; }
.us-table .us-r { text-align: right; font-variant-numeric: tabular-nums; }
.us-table th:first-child, .us-table td:first-child { padding-left: 14px; }
.us-table th:last-child, .us-table td:last-child { padding-right: 14px; }
.us-table td.us-name { max-width: 200px; overflow: hidden; text-overflow: ellipsis; }
.us-rest td { color: var(--dsw-alias-label-secondary); }
.us-notes { margin: 0; padding-left: 16px; color: var(--dsw-alias-label-secondary); font-size: 12px; display: flex; flex-direction: column; gap: 4px; }
.us-state { align-items: center; gap: 8px; padding: 36px 24px; text-align: center; }
.us-stateTitle { font-size: 13.5px; font-weight: 600; }
.us-stateText { max-width: 420px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.us-stateIcon { width: 22px; height: 22px; color: var(--dsw-alias-label-secondary); }
.us-stateIcon--error { color: var(--dsw-alias-state-error-primary); }
.us-spinner { width: 20px; height: 20px; border: 2px solid color-mix(in srgb, var(--dsw-alias-label-primary) 15%, transparent); border-top-color: var(--dsw-alias-label-primary); border-radius: 50%; animation: us-spin 0.9s linear infinite; }
@keyframes us-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .us-spinner { animation-duration: 3s; } }
.us-progress { width: min(240px, 100%); height: 6px; border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent); overflow: hidden; }
.us-progressFill { height: 100%; border-radius: 999px; background: var(--dsw-alias-state-success-primary); transition: width 0.3s ease; }
.us-banner { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border: 0.5px solid var(--dsw-alias-state-warn-primary); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); font-size: 12px; }
.us-banner--error { border-color: var(--dsw-alias-state-error-primary); }
.us-bannerTitle { font-weight: 500; color: var(--dsw-alias-state-warn-primary); }
.us-banner--error .us-bannerTitle { color: var(--dsw-alias-state-error-primary); }
.us-bannerPath { color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; overflow-wrap: anywhere; }
.us-bannerActions { display: flex; gap: 8px; padding-top: 2px; }

/* 提示靠近卡片顶部时改放到格子下方。 */
.us-tip[data-below='true'] { transform: translate(-50%, 8px); }
/* 窄页面：卡片内边距收紧，KPI 保持两列，时刻轴只留 0 / 6 / 12 / 18 点，热力图横向滚动。 */
.us-page[data-compact='true'] { padding-bottom: calc(28px + env(safe-area-inset-bottom)); }
.us-page[data-compact='true'] .us-card { padding: 12px; }
.us-page[data-compact='true'] .us-kpis { grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); }
.us-page[data-compact='true'] .us-tables { grid-template-columns: minmax(0, 1fr); }
.us-page[data-compact='true'] .us-hourAxis span:not([data-hour='0']):not([data-hour='6']):not([data-hour='12']):not([data-hour='18']) { visibility: hidden; }
.us-page[data-compact='true'] .us-highlights { grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); }
.us-page[data-compact='true'] .us-title { font-size: 15px; }
.us-heatScroll { overscroll-behavior-x: contain; }

/* 触屏：按钮与分段控件抬到 34px，热力图格子由脚本按 13px 起算；提示按点按出现。 */
@media (hover: none), (pointer: coarse) {
  .us-btn, .us-select { height: 34px; }
  .us-segBtn { height: 32px; }
  .us-metric { height: 30px; }
  .us-cell { border-radius: 3px; }
  .us-tip { white-space: normal; max-width: 220px; }
}
`;
		// src/usage-stats/view.ts
		/**
		* Pure presentation of Settings → 用量统计: the toolbar, the contribution heat
		* map, the KPI tiles, the hourly bars, and the detail tables, plus the
		* scanning, empty, and failure states. Every input arrives through props, so
		* the server renderer can exercise the whole tree in tests; fetching and
		* polling live in `client.ts`.
		*
		* @module dsh-session-map/usage-stats/view
		*/
		const h = react.createElement;
		/** Page copy; the plugin is Chinese-first like its other seats. */
		const COPY = {
			title: "用量统计",
			description: "从本机会话日志汇总 AI 的代码改动、对话与 Token 用量。只在本机计算，不上传。",
			overview: "概览",
			details: "明细",
			refresh: "刷新",
			retry: "重试",
			scanningTitle: "正在扫描会话日志…",
			scanningText: "第一次打开需要读完全部日志，之后只增量读取有变化的会话。",
			emptyTitle: "还没有可统计的记录",
			emptyText: "当前时间范围内没有会话活动。换一个时间范围，或先在任意会话里让 Agent 改点东西。",
			showAll: "查看全部时间",
			errorTitle: "统计读取失败",
			staleFailure: "本次刷新失败，下面仍是上一次读到的结果。",
			footnote: "统计 edit / write 工具的改动；bash 里改的文件不计入"
		};
		/** Range choices, in menu order. */
		const RANGE_OPTIONS = [
			{
				value: "365",
				label: "近一年"
			},
			{
				value: "180",
				label: "近半年"
			},
			{
				value: "90",
				label: "近 90 天"
			},
			{
				value: "30",
				label: "近 30 天"
			},
			{
				value: "all",
				label: "全部时间"
			}
		];
		/** Heat-map metric choices. */
		const METRIC_OPTIONS = [
			{
				value: "lines",
				label: "AI 改动行数"
			},
			{
				value: "tokens",
				label: "Token（输入 + 输出）"
			},
			{
				value: "turns",
				label: "对话轮次"
			},
			{
				value: "time",
				label: "Agent 运行时长"
			}
		];
		/** Origin filter choices. */
		const ORIGIN_OPTIONS = [
			{
				value: "all",
				label: "全部"
			},
			{
				value: "root",
				label: "主会话"
			},
			{
				value: "subagent",
				label: "子代理"
			}
		];
		/** Monday-first weekday names. */
		const WEEKDAYS = [
			"一",
			"二",
			"三",
			"四",
			"五",
			"六",
			"日"
		];
		/** Row caps of the detail tables; the rest folds into one row. */
		const TABLE_LIMITS = {
			projects: 10,
			models: 10,
			tools: 12,
			exts: 10
		};
		/** Thousands-separated integer. */
		function formatInt(value) {
			return Math.round(value).toLocaleString("en-US");
		}
		/** Compact count: 994.6K, 161.4M, 12.87B. */
		function formatCompact(value) {
			const abs = Math.abs(value);
			if (abs >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
			if (abs >= 1e6) return `${(value / 1e6).toFixed(1)}M`;
			if (abs >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
			return formatInt(value);
		}
		/** Duration in the largest readable unit. */
		function formatDuration(ms) {
			const minutes = ms / 6e4;
			if (minutes < 1) return ms <= 0 ? "0 分钟" : "不到 1 分钟";
			if (minutes < 60) return `${minutes.toFixed(minutes < 10 ? 1 : 0)} 分钟`;
			const hours = minutes / 60;
			return `${hours < 10 ? hours.toFixed(1) : formatInt(hours)} 小时`;
		}
		/** Percentage with one decimal. */
		function formatPercent(part, whole) {
			if (whole <= 0) return "0%";
			return `${(part / whole * 100).toFixed(1)}%`;
		}
		/** One value of a heat-map metric, with its unit. */
		function formatMetric(metric, value) {
			switch (metric) {
				case "lines": return `${formatInt(value)} 行`;
				case "tokens": return formatCompact(value);
				case "turns": return `${formatInt(value)} 轮`;
				case "time": return formatDuration(value);
			}
		}
		/** `2026-10-05` → `2026.10.05`. */
		function dottedDate(date) {
			return date.replaceAll("-", ".");
		}
		/** Local wall-clock `HH:MM` of an ISO time. */
		function formatClock(iso) {
			const date = new Date(iso);
			if (Number.isNaN(date.getTime())) return "";
			return date.toLocaleTimeString("zh-CN", {
				hour: "2-digit",
				minute: "2-digit",
				hour12: false
			});
		}
		/** A segmented control of mutually exclusive buttons. */
		function Segmented(props) {
			return h("div", {
				className: [
					"us-seg",
					props.plain === true ? "us-seg--plain" : "",
					props.className ?? ""
				].filter(Boolean).join(" "),
				role: "group",
				"aria-label": props.label
			}, ...props.options.map((option) => h("button", {
				key: option.value,
				type: "button",
				className: "us-segBtn",
				"aria-pressed": option.value === props.value,
				onClick: () => {
					props.onChange(option.value);
				}
			}, option.label)));
		}
		/** Small inline SVG icons used by the state cards. */
		function Icon({ kind }) {
			const paths = kind === "chart" ? [
				h("path", {
					key: "a",
					d: "M3 3v18h18"
				}),
				h("path", {
					key: "b",
					d: "M8 17v-5"
				}),
				h("path", {
					key: "c",
					d: "M13 17V7"
				}),
				h("path", {
					key: "d",
					d: "M18 17v-8"
				})
			] : [
				h("circle", {
					key: "a",
					cx: 12,
					cy: 12,
					r: 10
				}),
				h("path", {
					key: "b",
					d: "M12 8v4"
				}),
				h("path", {
					key: "c",
					d: "M12 16h.01"
				})
			];
			return h("svg", {
				className: kind === "alert" ? "us-stateIcon us-stateIcon--error" : "us-stateIcon",
				viewBox: "0 0 24 24",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: 2,
				strokeLinecap: "round",
				strokeLinejoin: "round",
				"aria-hidden": true
			}, ...paths);
		}
		/** Scanning progress card. */
		function ScanningCard({ progress }) {
			const percent = progress.total === 0 ? 0 : Math.round(progress.done / progress.total * 100);
			return h("div", {
				className: "us-card us-state",
				role: "status",
				"aria-live": "polite"
			}, h("div", {
				className: "us-spinner",
				"aria-hidden": true
			}), h("div", { className: "us-stateTitle" }, COPY.scanningTitle), h("div", { className: "us-stateText" }, COPY.scanningText), progress.total === 0 ? null : h("div", {
				className: "us-progress",
				role: "progressbar",
				"aria-valuemin": 0,
				"aria-valuemax": progress.total,
				"aria-valuenow": progress.done
			}, h("div", {
				className: "us-progressFill",
				style: { width: `${String(percent)}%` }
			})), progress.total === 0 ? null : h("div", { className: "us-sub us-mono" }, `已读 ${formatInt(progress.done)} / ${formatInt(progress.total)} 个会话`));
		}
		/** Empty-range card. */
		function EmptyCard(props) {
			return h("div", { className: "us-card us-state" }, h(Icon, { kind: "chart" }), h("div", { className: "us-stateTitle" }, COPY.emptyTitle), h("div", { className: "us-stateText" }, COPY.emptyText), props.range === "all" ? null : h("button", {
				type: "button",
				className: "us-btn",
				onClick: props.onShowAll
			}, COPY.showAll));
		}
		/** Failure card shown when no numbers exist yet. */
		function ErrorCard(props) {
			return h("div", {
				className: "us-card us-state",
				role: "alert"
			}, h(Icon, { kind: "alert" }), h("div", { className: "us-stateTitle" }, COPY.errorTitle), h("div", { className: "us-stateText" }, props.message), h("button", {
				type: "button",
				className: "us-btn",
				onClick: props.onRetry
			}, COPY.retry));
		}
		/** Warning banner listing logs the scan could not count. */
		function SkippedBanner({ skipped }) {
			const shown = skipped.slice(0, 3);
			return h("div", {
				className: "us-banner",
				role: "status"
			}, h("div", { className: "us-bannerTitle" }, `有 ${formatInt(skipped.length)} 个会话日志无法读取，已跳过；其余数据照常显示。`), ...shown.map((item) => h("div", {
				key: item.path,
				className: "us-bannerPath",
				title: item.reason
			}, `${item.path} — ${item.reason}`)), skipped.length > shown.length ? h("div", { className: "us-bannerPath" }, `…等 ${formatInt(skipped.length)} 个`) : null);
		}
		/** The big number at the top of the heat-map card. */
		function HeatTotal(props) {
			let value = 0;
			let added = 0;
			let removed = 0;
			for (const day of props.series.values()) {
				value += day.value;
				added += day.added;
				removed += day.removed;
			}
			const big = props.metric === "lines" ? formatInt(value) : props.metric === "tokens" ? formatCompact(value) : props.metric === "turns" ? formatInt(value) : formatDuration(value);
			return h("div", { className: "us-bigRow" }, h("span", { className: "us-big" }, big), props.metric === "lines" ? h("span", { className: "us-mono" }, h("span", { className: "us-add" }, `+${formatInt(added)}`), " ", h("span", { className: "us-del" }, `−${formatInt(removed)}`)) : null);
		}
		/**
		* 热力图一格的最窄宽度：鼠标上允许缩到 5px；触屏上必须留到能点中，热力图因此横向滚动。
		* @param coarse - 主要输入设备是否为触屏。
		* @returns 一格的最小边长，单位像素。
		*/
		function heatCellWidth(coarse) {
			return coarse ? 13 : 5;
		}
		/** Gap between heat cells, both directions (mirrors `.us-cells` in css.ts). */
		const HEAT_GAP = 2;
		/** Weekday label column, including its right padding (mirrors `.us-heatGrid`). */
		const HEAT_LABEL_COLUMN = 24;
		/**
		* Width of the heat grid when every cell is `cell` px wide. The columns are
		* `1fr` squares, so the grid fits its card: clamping this width between the
		* two cell sizes is the whole layout.
		* @param weeks - week columns.
		* @param cell - cell edge in px.
		* @returns grid width in px.
		*/
		function heatGridWidth(weeks, cell) {
			return HEAT_LABEL_COLUMN + weeks * cell + Math.max(0, weeks - 1) * HEAT_GAP;
		}
		/**
		* GitHub-style contribution card: metric and origin switches, the week grid,
		* four highlights, and the legend.
		* @param props - report and the two switches.
		* @returns the card.
		*/
		function HeatmapCard(props) {
			const { report, metric, origin } = props;
			const series = react.useMemo(() => daySeries(report.daily, origin, metric), [
				report,
				origin,
				metric
			]);
			const calendar = react.useMemo(() => buildCalendar(report.start, report.end), [report.start, report.end]);
			const values = [...series.values()].map((day) => day.value);
			const cuts = quartileCuts(values);
			const max = values.length === 0 ? 0 : Math.max(...values);
			const highlights = seriesHighlights(series, report.start, report.end);
			const [hover, setHover] = react.useState(null);
			const cardRef = react.useRef(null);
			const scrollRef = react.useRef(null);
			const weeks = calendar.weeks.length;
			const cellMin = heatCellWidth(useCoarsePointer());
			react.useEffect(() => {
				const scroller = scrollRef.current;
				if (scroller !== null) scroller.scrollLeft = scroller.scrollWidth;
			}, [weeks, cellMin]);
			react.useEffect(() => {
				if (hover === null) return void 0;
				const card = cardRef.current;
				const doc = card?.ownerDocument;
				if (card === null || doc === void 0) return void 0;
				const dismiss = (event) => {
					const target = event.target;
					if (target instanceof Node && card.contains(target)) return;
					setHover(null);
				};
				doc.addEventListener("pointerdown", dismiss, true);
				return () => {
					doc.removeEventListener("pointerdown", dismiss, true);
				};
			}, [hover]);
			const readCell = (event) => {
				const target = event.target;
				const date = target.dataset.date;
				const card = cardRef.current;
				if (date === void 0 || card === null) return;
				const cell = target.getBoundingClientRect();
				const box = card.getBoundingClientRect();
				const center = cell.left + cell.width / 2 - box.left;
				const x = box.width > 180 ? Math.min(Math.max(center, 90), box.width - 90) : box.width / 2;
				const above = cell.top - box.top;
				setHover((previous) => previous?.date === date ? previous : {
					date,
					x,
					y: above < 64 ? cell.bottom - box.top : above,
					below: above < 64
				});
			};
			const hovered = hover === null ? void 0 : series.get(hover.date);
			const cellNodes = [];
			calendar.weeks.forEach((week, column) => {
				week.forEach((cell, row) => {
					const key = `${String(column)}-${String(row)}`;
					if (cell === null || !cell.inRange) {
						cellNodes.push(h("div", {
							key,
							className: "us-cell us-cell--void"
						}));
						return;
					}
					const level = levelOf(series.get(cell.date)?.value ?? 0, cuts, max);
					const classes = ["us-cell"];
					if (level > 0) classes.push(`us-cell--${String(level)}`);
					if (hover?.date === cell.date) classes.push("us-cell--hover");
					cellNodes.push(h("div", {
						key,
						className: classes.join(" "),
						"data-date": cell.date
					}));
				});
			});
			const endYear = report.end.slice(0, 4);
			const monthLabel = (month) => {
				const [year, mm] = month.split("-");
				return year === endYear ? `${String(Number(mm))}月` : `${year ?? ""}年${String(Number(mm))}月`;
			};
			const current = highlights.current;
			const summary = `${report.start} 至 ${report.end}，${formatInt(series.size)} 天有记录`;
			return h("div", {
				className: "us-card",
				ref: cardRef
			}, h("div", { className: "us-heatHead" }, h("div", { className: "us-heatTotals" }, h("select", {
				className: "us-metric",
				"aria-label": "热力图指标",
				value: metric,
				onChange: (event) => {
					props.onMetric(event.target.value);
				}
			}, ...METRIC_OPTIONS.map((option) => h("option", {
				key: option.value,
				value: option.value
			}, option.label))), h(HeatTotal, {
				metric,
				series
			})), h(Segmented, {
				options: ORIGIN_OPTIONS,
				value: origin,
				onChange: props.onOrigin,
				label: "会话来源",
				plain: true,
				className: "us-originSeg"
			})), h("div", {
				className: "us-heatScroll",
				ref: scrollRef
			}, h("div", {
				className: "us-heatGrid",
				style: {
					"--us-weeks": String(weeks),
					minWidth: `${String(heatGridWidth(weeks, cellMin))}px`,
					maxWidth: `${String(heatGridWidth(weeks, 14))}px`
				}
			}, h("div", {
				className: "us-corner",
				"aria-hidden": true
			}), h("div", {
				className: "us-months",
				"aria-hidden": true,
				style: { gridRow: 1 }
			}, ...calendar.months.map((label) => h("span", {
				key: `${String(label.year)}-${String(label.month)}`,
				className: "us-month",
				style: { gridColumnStart: label.column + 1 }
			}, `${String(label.month)}月`))), h("div", {
				className: "us-weekdays",
				"aria-hidden": true,
				style: { gridRow: 2 }
			}, ...WEEKDAYS.map((day, index) => h("span", { key: day }, index % 2 === 0 ? day : ""))), h("div", {
				className: "us-cells",
				style: { gridRow: 2 },
				role: "img",
				"aria-label": summary,
				onMouseOver: readCell,
				onPointerDown: readCell,
				onMouseLeave: () => {
					setHover(null);
				}
			}, ...cellNodes))), hover === null ? null : h("div", {
				className: "us-tip",
				"data-below": hover.below ? "true" : "false",
				style: {
					left: `${String(hover.x)}px`,
					top: `${String(hover.y)}px`
				}
			}, h("div", { className: "us-tipSub" }, `${hover.date} 周${WEEKDAYS[mondayIndex(hover.date)] ?? ""}`), h("div", null, h("span", { className: "us-tipValue" }, hovered === void 0 ? "没有记录" : formatMetric(metric, hovered.value)), hovered !== void 0 && metric === "lines" ? h("span", { className: "us-tipSub" }, `  +${formatInt(hovered.added)} −${formatInt(hovered.removed)}`) : null)), h("div", { className: "us-highlights" }, h("div", { className: "us-hl" }, h("span", { className: "us-label" }, "最活跃月份"), h("span", { className: "us-hlValue" }, highlights.topMonth === null ? "—" : monthLabel(highlights.topMonth.month)), h("span", { className: "us-sub" }, highlights.topMonth === null ? "\xA0" : formatMetric(metric, highlights.topMonth.value))), h("div", { className: "us-hl" }, h("span", { className: "us-label" }, "最活跃的一天"), h("span", { className: "us-hlValue" }, highlights.topDay === null ? "—" : dottedDate(highlights.topDay.date)), h("span", { className: "us-sub" }, highlights.topDay === null ? "\xA0" : formatMetric(metric, highlights.topDay.value))), h("div", { className: "us-hl" }, h("span", { className: "us-label" }, "最长连续"), h("span", { className: "us-hlValue" }, `${formatInt(highlights.longest?.length ?? 0)} 天`), h("span", { className: "us-sub" }, highlights.longest === null ? "\xA0" : highlights.longest.from === highlights.longest.to ? dottedDate(highlights.longest.from) : `${dottedDate(highlights.longest.from).slice(5)} – ${dottedDate(highlights.longest.to).slice(5)}`)), h("div", { className: "us-hl" }, h("span", { className: "us-label" }, "当前连续"), h("span", { className: "us-hlValue" }, `${formatInt(current.length)} 天`), h("span", { className: "us-sub" }, current.length === 0 ? "今天还没有记录" : current.endsToday ? "截至今天" : "截至昨天"))), h("div", { className: "us-heatFoot" }, h("span", {
				className: "us-legend",
				"aria-hidden": true
			}, h("span", null, "少"), ...[
				0,
				1,
				2,
				3,
				4
			].map((level) => h("i", {
				key: level,
				className: level === 0 ? "us-cell" : `us-cell us-cell--${String(level)}`
			})), h("span", null, "多")), h("span", { className: "us-footNote" }, `ⓘ ${COPY.footnote}`)));
		}
		/** One KPI tile. */
		function Kpi(props) {
			return h("div", { className: "us-kpi" }, h("span", { className: "us-label" }, props.label), h("span", { className: "us-kpiValue" }, props.value), h("span", { className: "us-sub" }, props.sub));
		}
		/** The six range totals. */
		function KpiTiles({ report }) {
			const { totals, sessions } = report;
			const perSession = sessions.total === 0 ? 0 : totals.turns / sessions.total;
			const perTurn = totals.turns === 0 ? 0 : totals.activeMs / totals.turns;
			return h("div", { className: "us-kpis" }, h(Kpi, {
				label: "会话",
				value: formatInt(sessions.total),
				sub: `主会话 ${formatInt(sessions.root)} · 子代理 ${formatInt(sessions.subagent)}`
			}), h(Kpi, {
				label: "对话轮次",
				value: formatInt(totals.turns),
				sub: `平均每会话 ${perSession.toFixed(1)} 轮`
			}), h(Kpi, {
				label: "Agent 运行时长",
				value: formatDuration(totals.activeMs),
				sub: `平均每轮 ${formatDuration(perTurn)}`
			}), h(Kpi, {
				label: "Token",
				value: formatCompact(totals.inputTokens + totals.outputTokens),
				sub: `输入 ${formatCompact(totals.inputTokens)} · 输出 ${formatCompact(totals.outputTokens)}`
			}), h(Kpi, {
				label: "缓存命中",
				value: formatCompact(totals.cacheReadTokens),
				sub: `命中率 ${formatPercent(totals.cacheReadTokens, totals.cacheReadTokens + totals.inputTokens)}`
			}), h(Kpi, {
				label: "工具调用",
				value: formatCompact(totals.toolCalls),
				sub: `失败 ${formatInt(totals.toolFailures)} · ${formatPercent(totals.toolFailures, totals.toolCalls)}`
			}));
		}
		/** User messages by local hour. */
		function HoursCard({ report }) {
			const max = Math.max(0, ...report.hours);
			const peak = max === 0 ? -1 : report.hours.indexOf(max);
			return h("div", { className: "us-card" }, h("div", { className: "us-cardHead" }, h("h2", { className: "us-cardTitle" }, "一天中的活跃时段"), h("span", { className: "us-cardHint" }, peak === -1 ? "按你发出的消息数" : `按你发出的消息数 · 高峰 ${String(peak).padStart(2, "0")}:00`)), h("div", {
				className: "us-hours",
				role: "img",
				"aria-label": peak === -1 ? "没有消息" : `消息最多的时段是 ${String(peak)} 点`
			}, ...report.hours.map((count, hour) => h("div", {
				key: hour,
				className: hour === peak ? "us-bar us-bar--peak" : "us-bar",
				style: { height: max === 0 ? "2px" : `${String(Math.max(3, count / max * 100))}%` },
				title: `${String(hour).padStart(2, "0")}:00 · ${formatInt(count)} 条消息`
			}))), h("div", {
				className: "us-hourAxis",
				"aria-hidden": true
			}, ...report.hours.map((_, hour) => h("span", {
				key: hour,
				"data-hour": String(hour)
			}, hour % 3 === 0 ? String(hour) : ""))));
		}
		/** One titled table card with a row cap. */
		function TableCard(props) {
			const shown = props.rows.slice(0, props.limit);
			const rest = props.rows.slice(props.limit);
			return h("section", { className: props.wide === true ? "us-card us-tableCard us-wide" : "us-card us-tableCard" }, h("div", { className: "us-cardHead" }, h("h2", { className: "us-cardTitle" }, props.title), h("span", { className: "us-cardHint" }, props.hint)), props.rows.length === 0 ? h("div", {
				className: "us-sub",
				style: { padding: "0 14px 12px" }
			}, props.empty) : h("div", { className: "us-tableScroll" }, h("table", { className: "us-table" }, h("thead", null, h("tr", null, ...props.columns.map((column) => h("th", {
				key: column.title,
				className: column.right === true ? "us-r" : void 0
			}, column.title)))), h("tbody", null, ...shown.map((row) => h("tr", { key: props.rowKey(row) }, ...props.columns.map((column, index) => h("td", {
				key: column.title,
				className: [
					column.right === true ? "us-r" : "",
					index === 0 ? "us-name" : "",
					column.className?.(row) ?? ""
				].filter(Boolean).join(" ") || void 0
			}, column.cell(row))))), rest.length === 0 ? null : h("tr", {
				key: "__rest",
				className: "us-rest"
			}, ...props.columns.map((column, index) => h("td", {
				key: column.title,
				className: column.right === true ? "us-r" : void 0
			}, index === 0 ? `其余 ${formatInt(rest.length)} 项` : column.rest?.(rest) ?? "")))))));
		}
		/** Sum a numeric field over rows. */
		function total(rows, pick) {
			return rows.reduce((sum, row) => sum + pick(row), 0);
		}
		/** Signed added count. */
		const plus = (value) => h("span", { className: "us-add" }, value === 0 ? "0" : `+${formatInt(value)}`);
		/** Signed removed count. */
		const minus = (value) => h("span", { className: "us-del" }, value === 0 ? "0" : `−${formatInt(value)}`);
		/** Whether a tool's failure rate deserves the error color. */
		function highFailure(calls, failures) {
			return failures >= 3 && calls > 0 && failures / calls >= .05;
		}
		/** The detail tab: projects, models, tools, file types, and the counting rules. */
		function DetailTables({ report }) {
			return h("div", { className: "us-tables" }, h(TableCard, {
				title: "按项目",
				hint: `共 ${formatInt(report.projects.length)} 个工作目录 · 按改动行数排序`,
				rows: report.projects,
				limit: TABLE_LIMITS.projects,
				rowKey: (row) => row.cwd,
				wide: true,
				empty: "这个时间范围内没有会话。",
				columns: [
					{
						title: "项目",
						cell: (row) => h("span", { title: row.cwd }, row.name)
					},
					{
						title: "会话",
						right: true,
						cell: (row) => formatInt(row.sessions),
						rest: (rows) => formatInt(total(rows, (row) => row.sessions))
					},
					{
						title: "轮次",
						right: true,
						cell: (row) => formatInt(row.turns),
						rest: (rows) => formatInt(total(rows, (row) => row.turns))
					},
					{
						title: "新增",
						right: true,
						cell: (row) => plus(row.added),
						rest: (rows) => plus(total(rows, (row) => row.added))
					},
					{
						title: "删除",
						right: true,
						cell: (row) => minus(row.removed),
						rest: (rows) => minus(total(rows, (row) => row.removed))
					},
					{
						title: "Token",
						right: true,
						cell: (row) => formatCompact(row.tokens),
						rest: (rows) => formatCompact(total(rows, (row) => row.tokens))
					}
				]
			}), h(TableCard, {
				title: "按模型",
				hint: "每次模型回复计一步",
				rows: report.models,
				limit: TABLE_LIMITS.models,
				rowKey: (row) => row.model,
				wide: true,
				empty: "没有模型回复。",
				columns: [
					{
						title: "模型",
						cell: (row) => h("span", { title: row.providers.join(", ") }, row.model)
					},
					{
						title: "步数",
						right: true,
						cell: (row) => formatInt(row.steps),
						rest: (rows) => formatInt(total(rows, (row) => row.steps))
					},
					{
						title: "输入",
						right: true,
						cell: (row) => row.withUsage === 0 ? "—" : formatCompact(row.inputTokens),
						rest: (rows) => formatCompact(total(rows, (row) => row.inputTokens))
					},
					{
						title: "输出",
						right: true,
						cell: (row) => row.withUsage === 0 ? "—" : formatCompact(row.outputTokens),
						rest: (rows) => formatCompact(total(rows, (row) => row.outputTokens))
					},
					{
						title: "缓存命中",
						right: true,
						cell: (row) => row.withUsage === 0 ? "—" : formatCompact(row.cacheReadTokens),
						rest: (rows) => formatCompact(total(rows, (row) => row.cacheReadTokens))
					}
				]
			}), h(TableCard, {
				title: "按工具",
				hint: "失败 = 工具结果标记为错误",
				rows: report.tools,
				limit: TABLE_LIMITS.tools,
				rowKey: (row) => row.name,
				empty: "没有工具调用。",
				columns: [
					{
						title: "工具",
						cell: (row) => row.name
					},
					{
						title: "调用",
						right: true,
						cell: (row) => formatInt(row.calls),
						rest: (rows) => formatInt(total(rows, (row) => row.calls))
					},
					{
						title: "失败",
						right: true,
						cell: (row) => formatInt(row.failures),
						rest: (rows) => formatInt(total(rows, (row) => row.failures))
					},
					{
						title: "失败率",
						right: true,
						cell: (row) => formatPercent(row.failures, row.calls),
						className: (row) => highFailure(row.calls, row.failures) ? "us-del" : void 0,
						rest: (rows) => formatPercent(total(rows, (row) => row.failures), total(rows, (row) => row.calls))
					}
				]
			}), h(TableCard, {
				title: "按文件类型",
				hint: "edit / write 改动的文件扩展名",
				rows: report.exts,
				limit: TABLE_LIMITS.exts,
				rowKey: (row) => row.ext,
				empty: "没有文件改动。",
				columns: [
					{
						title: "类型",
						cell: (row) => row.ext
					},
					{
						title: "新增",
						right: true,
						cell: (row) => plus(row.added),
						rest: (rows) => plus(total(rows, (row) => row.added))
					},
					{
						title: "删除",
						right: true,
						cell: (row) => minus(row.removed),
						rest: (rows) => minus(total(rows, (row) => row.removed))
					}
				]
			}), h("section", { className: "us-card us-wide" }, h("div", { className: "us-cardHead" }, h("h2", { className: "us-cardTitle" }, "ⓘ 统计口径")), h("ul", { className: "us-notes" }, h("li", null, "改动行数：edit / write 工具结果里的 diff 逐行比对出新增和删除；新建文件按写入的行数计为新增。失败的调用不计。"), h("li", null, "分叉会话从源会话继承的前缀不重复计入，只算分叉之后的部分。"), h("li", null, "主会话 / 子代理按会话头的 origin 区分；Agent Teams 的队友计入主会话。"), h("li", null, "通过 bash（sed -i、cat >、git apply 等）改的文件没有 diff 记录，不计入。"), h("li", null, "运行时长是每轮从开始到结束的时间；Token = 输入 + 输出，缓存命中单独统计。"), h("li", null, `按浏览器时区（${report.timeZone}）切分日期和小时。`))));
		}
		/**
		* The whole page for one state.
		* @param props - body state and every control's value and callback.
		* @returns the page element.
		*/
		function UsageStatsPage(props) {
			const { body } = props;
			const ready = body.kind === "ready" ? body : null;
			const measured = useElementWidth(props.width);
			const otherRange = ready !== null && ready.report.range !== props.range ? RANGE_OPTIONS.find((option) => option.value === ready.report.range)?.label ?? ready.report.range : null;
			const meta = ready === null ? null : otherRange !== null ? `显示的是「${otherRange}」的数据${props.busy ? " · 正在切换…" : ""}` : `${formatInt(ready.report.sessions.total)} 个会话 · ${ready.refreshing ? "正在更新…" : `更新于 ${formatClock(ready.scannedAt)}`}`;
			let content;
			if (body.kind === "loading") content = h(ScanningCard, { progress: {
				done: 0,
				total: 0
			} });
			else if (body.kind === "scanning") content = h(ScanningCard, { progress: body.progress });
			else if (body.kind === "error") content = h(ErrorCard, {
				message: body.message,
				onRetry: props.onRefresh
			});
			else if (body.report.sessions.total === 0) content = h(EmptyCard, {
				range: body.report.range,
				onShowAll: () => {
					props.onRange("all");
				}
			});
			else if (props.tab === "overview") content = [
				h(HeatmapCard, {
					key: "heat",
					report: body.report,
					metric: props.metric,
					onMetric: props.onMetric,
					origin: props.origin,
					onOrigin: props.onOrigin
				}),
				h(KpiTiles, {
					key: "kpi",
					report: body.report
				}),
				h(HoursCard, {
					key: "hours",
					report: body.report
				})
			];
			else content = h(DetailTables, { report: body.report });
			return h("div", {
				className: "us-page",
				ref: measured.ref,
				"data-compact": measured.width < 640 ? "true" : "false"
			}, h("style", null, USAGE_CSS), h("div", { className: "us-inner" }, h("header", { className: "us-head" }, h("h1", { className: "us-title" }, COPY.title), h("p", { className: "us-desc" }, COPY.description)), h("div", { className: "us-toolbar" }, h(Segmented, {
				options: [{
					value: "overview",
					label: COPY.overview
				}, {
					value: "details",
					label: COPY.details
				}],
				value: props.tab,
				onChange: props.onTab,
				label: "视图"
			}), h("div", { className: "us-toolbarEnd" }, meta === null ? null : h("span", { className: "us-meta" }, meta), h("select", {
				className: "us-select",
				"aria-label": "时间范围",
				value: props.range,
				onChange: (event) => {
					props.onRange(event.target.value);
				}
			}, ...RANGE_OPTIONS.map((option) => h("option", {
				key: option.value,
				value: option.value
			}, option.label))), h("button", {
				type: "button",
				className: "us-btn",
				onClick: props.onRefresh,
				disabled: props.busy || body.kind === "scanning"
			}, props.busy ? "读取中…" : COPY.refresh))), props.staleFailure === null ? null : h("div", {
				className: "us-banner us-banner--error",
				role: "alert"
			}, h("div", { className: "us-bannerTitle" }, COPY.staleFailure), h("div", { className: "us-bannerPath" }, props.staleFailure)), ready !== null && ready.skipped.length > 0 ? h(SkippedBanner, { skipped: ready.skipped }) : null, otherRange === null ? content : h("div", { className: "us-dim" }, content)));
		}
		/** One request to the Host route on the page's own origin. */
		async function requestState(request, signal) {
			const url = new URL(`${USAGE_STATS_ROUTE}/state`, document.baseURI);
			url.searchParams.set("range", request.range);
			url.searchParams.set("tz", request.timeZone);
			if (request.refresh) url.searchParams.set("refresh", "1");
			const response = await fetch(url, {
				method: "GET",
				cache: "no-store",
				...signal === void 0 ? {} : { signal }
			});
			const text = await response.text();
			let body;
			try {
				body = text === "" ? void 0 : JSON.parse(text);
			} catch {
				throw new Error(response.status === 404 ? "没有找到统计接口，请重启 DSH 后再打开" : `Host 返回了无法解析的响应（HTTP ${String(response.status)}）`);
			}
			if (body === void 0) throw new Error(`Host 没有返回统计数据（HTTP ${String(response.status)}）`);
			return stateFromEnvelope(body);
		}
		/**
		* Build the page runtime over the running page.
		* @param _ctx - browser root context; the route is same-origin, so no service is read.
		* @returns the runtime the settings page calls.
		*/
		function createUsageStatsRuntime(_ctx) {
			return {
				async load(request, signal) {
					return await requestState(request, signal);
				},
				timeZone() {
					try {
						return Intl.DateTimeFormat().resolvedOptions().timeZone;
					} catch {
						return "UTC";
					}
				}
			};
		}
		/** Whether an unknown thrown value is the abort of a page-owned request. */
		function isAbortError(error) {
			return typeof error === "object" && error !== null && error.name === "AbortError";
		}
		/** Printable text for an unknown thrown value. */
		function errorText(error) {
			if (error instanceof Error) return error.message;
			return String(error);
		}
		/**
		* Build the Settings section body.
		* @param runtime - Host and browser capabilities.
		* @returns a slot component rendering the usage statistics page.
		*/
		function createUsageStatsSettings(runtime) {
			return function UsageStatsSettings() {
				const [body, setBody] = react.useState({ kind: "loading" });
				const [tab, setTab] = react.useState("overview");
				const [range, setRange] = react.useState("365");
				const [metric, setMetric] = react.useState("lines");
				const [origin, setOrigin] = react.useState("all");
				const [busy, setBusy] = react.useState(false);
				const [staleFailure, setStaleFailure] = react.useState(null);
				const inFlight = react.useRef(null);
				const timer = react.useRef(null);
				const hasData = react.useRef(false);
				const rangeRef = react.useRef(range);
				rangeRef.current = range;
				const read = react.useCallback(async (refresh) => {
					if (timer.current !== null) clearTimeout(timer.current);
					timer.current = null;
					inFlight.current?.abort();
					const controller = new AbortController();
					inFlight.current = controller;
					setBusy(true);
					let again = false;
					try {
						const next = await runtime.load({
							range: rangeRef.current,
							timeZone: runtime.timeZone(),
							refresh
						}, controller.signal);
						if (controller.signal.aborted) return;
						setStaleFailure(null);
						if (next.status === "scanning") {
							if (!hasData.current) setBody({
								kind: "scanning",
								progress: next.progress
							});
							again = true;
						} else {
							hasData.current = true;
							setBody({
								kind: "ready",
								report: next.report,
								scannedAt: next.scannedAt,
								refreshing: next.refreshing,
								skipped: next.skipped
							});
							again = next.refreshing;
						}
					} catch (error) {
						if (isAbortError(error) || controller.signal.aborted) return;
						const message = errorText(error);
						if (hasData.current) {
							setStaleFailure(message);
							setBody((previous) => previous.kind === "ready" && previous.refreshing ? {
								...previous,
								refreshing: false
							} : previous);
						} else setBody({
							kind: "error",
							message
						});
					} finally {
						if (inFlight.current === controller) {
							inFlight.current = null;
							setBusy(false);
							if (again) timer.current = setTimeout(() => {
								read(false);
							}, 800);
						}
					}
				}, []);
				react.useEffect(() => {
					read(false);
				}, [read, range]);
				react.useEffect(() => () => {
					inFlight.current?.abort();
					if (timer.current !== null) clearTimeout(timer.current);
				}, []);
				return react.createElement(UsageStatsPage, {
					body,
					tab,
					onTab: setTab,
					range,
					onRange: setRange,
					metric,
					onMetric: setMetric,
					origin,
					onOrigin: setOrigin,
					onRefresh: () => {
						read(true);
					},
					busy,
					staleFailure
				});
			};
		}
		// src/session-map/graph.ts
		/**
		* Canvas construction: the union tree of user turns over the listed Sessions,
		* the session heads that anchor turns-less Sessions, and the folded runs that
		* keep long chains readable.
		*
		* A Session is not a node here: it is a colour, a label on its first own turn,
		* and — when it has no own turn at all — a head chip. A fork child's log begins
		* with a copy of its parent's turns, so those leading turns are matched against
		* the parent's outline and drawn ONCE, on the ancestor's chain; the child's head
		* hangs from the turn the fork actually happened at.
		*
		* A fork created by a current Harness records no parent Session at all: the
		* child is an independent seeded Session and only the copied event prefix ties
		* it to its source. Sessions without a recorded parent therefore recover their
		* lineage from that prefix ({@link inferLineageParents}); the recorded parent
		* stays authoritative wherever an older Harness wrote one.
		*
		* Everything here is a pure function of the listed Sessions, the Workspace
		* membership, and the fold switches, so equal inputs always produce an equal
		* layout and the Views can rebuild it on every render.
		*
		* @module dsh-session-map/session-map/graph
		*/
		/**
		* The Session the app is showing, taken from the listed rows.
		*
		* The Session list snapshot carries no `current` field: the controller publishes
		* `{ ids, byId, phase, projectionsBySession }` and every shipped package derives
		* the foreground Session as the row the main view retains. A row without
		* retention counts is not it, so a list that has not been adopted yet answers
		* `undefined` rather than naming an arbitrary Session.
		* @param byId - listed Session summaries, in host order.
		* @returns the retained Session's id, or `undefined` when nothing retains one.
		*/
		function mainSessionId(byId) {
			for (const id of Object.keys(byId)) if ((byId[id]?.retainedBy?.mainView ?? 0) > 0) return id;
		}
		/** The tone palette size; the CSS sheet defines one rule per index. */
		const TONE_COUNT = 8;
		/**
		* A stable 0..7 tone for one Session id.
		* @param id - the Session id.
		* @returns the tone index.
		*/
		function toneOf(id) {
			let hash = 2166136261;
			for (let index = 0; index < id.length; index += 1) {
				hash ^= id.charCodeAt(index);
				hash = Math.imul(hash, 16777619);
			}
			return (hash >>> 0) % TONE_COUNT;
		}
		/**
		* The label a Session shows: its projected title, or its id when it has none.
		* @param summary - the listed row, when it is listed.
		* @param id - the Session id used as the fallback.
		* @returns the display label.
		*/
		function sessionLabel(summary, id) {
			if (summary === void 0) return String(id);
			const title = summary.displayTitle;
			if (typeof title === "string" && title !== "") return title;
			return String(id);
		}
		/**
		* Normalise one wire outline entry. Every field is re-checked: the projection is
		* wire data, not a type this plugin controls.
		* @param entry - the entry the Host projected.
		* @param index - its position, used only when `turn` is absent.
		* @returns the compared identity and displayed previews.
		*/
		function turnEntry(entry, index) {
			const record = typeof entry === "object" && entry !== null ? entry : void 0;
			const turn = record === void 0 ? void 0 : record.turn;
			const seq = record === void 0 ? void 0 : record.seq;
			const prompt = record === void 0 ? void 0 : record.prompt;
			const response = record === void 0 ? void 0 : record.response;
			return {
				turn: typeof turn === "number" ? turn : index + 1,
				seq: typeof seq === "number" ? seq : void 0,
				prompt: typeof prompt === "string" ? prompt : "",
				response: typeof response === "string" ? response : ""
			};
		}
		/**
		* Whether two outlines carry the same turn at one position.
		*
		* The child's inherited prefix is a copy of the parent's events, so the turn
		* number and both bounded previews agree. `seq` is deliberately not required:
		* a seed may renumber it, while the turn number is host-assigned and copied.
		* @param left - the child's entry.
		* @param right - the parent's entry.
		* @returns true when the entries are the same turn.
		*/
		function sameTurn(left, right) {
			if (left === void 0 || right === void 0) return false;
			return left.turn === right.turn && left.prompt === right.prompt && left.response === right.response;
		}
		/** The turn outline a listed Session's own projection values carry, if any. */
		function outlineOf(summary) {
			if (summary === void 0) return void 0;
			const values = summary.projectionValues;
			if (values === void 0 || values === null) return void 0;
			const outline = values.turnOutline;
			if (!Array.isArray(outline)) return void 0;
			return outline;
		}
		/**
		* Normalise one Session's outline and remember whether the projection existed.
		* @param summary - the listed row, when it is listed.
		* @returns the entries, plus whether the projection was absent.
		*/
		function outlineFor(summary) {
			const outline = outlineOf(summary);
			if (outline === void 0) return {
				entries: [],
				missing: true
			};
			return {
				entries: outline.map((entry, index) => turnEntry(entry, index)),
				missing: false
			};
		}
		/**
		* Longest common prefix of two outlines, by {@link sameTurn}.
		* @param left - the child's entries.
		* @param right - the parent's entries.
		* @returns the matched length.
		*/
		function commonPrefix(left, right) {
			let shared = 0;
			while (shared < left.length && shared < right.length && sameTurn(left[shared], right[shared])) shared += 1;
			return shared;
		}
		/**
		* Whether two outline entries are the same inherited turn.
		*
		* A fork child's log begins with a verbatim copy of the source events, so a
		* copied turn keeps the source's host-assigned turn number, its `turn/start`
		* seq, and both bounded previews. Requiring the seq tells that copied prefix
		* apart from two unrelated Sessions that merely open with the same prompt.
		* @param left - one entry.
		* @param right - the other entry.
		* @returns true when the entries can only be one copied turn.
		*/
		function sameInheritedTurn(left, right) {
			if (!sameTurn(left, right) || left === void 0 || right === void 0) return false;
			if (left.seq === void 0 || right.seq === void 0) return true;
			return left.seq === right.seq;
		}
		/** Collapse a preview and drop its clipped-tail marker, for prefix comparison. */
		function previewText(text) {
			return text.replace(/\s+/g, " ").trim().replace(/…$/, "");
		}
		/**
		* Whether two response previews can describe one turn at a fork cut taken
		* mid-turn: the child copied the text written so far and the source kept
		* writing, so one preview is a prefix of the other. An unsettled preview is
		* empty and therefore a prefix of anything.
		* @param left - the child's preview.
		* @param right - the source's preview.
		* @returns true when neither preview contradicts the other.
		*/
		function previewsAgree(left, right) {
			const a = previewText(left);
			const b = previewText(right);
			return a === b || a.startsWith(b) || b.startsWith(a);
		}
		/**
		* Whether two entries can be the fork cut turn itself: same host-assigned turn
		* number, same seq, same prompt, and a response preview that agrees as a
		* mid-turn copy. Only the cut turn may disagree this way; see
		* {@link inheritedPrefix}.
		* @param left - the child's entry at the cut.
		* @param right - the source's entry at the cut.
		* @returns true when the entries can be that one turn.
		*/
		function sameForkBoundaryTurn(left, right) {
			if (left === void 0 || right === void 0) return false;
			if (left.turn !== right.turn || left.prompt !== right.prompt) return false;
			if (left.seq !== void 0 && right.seq !== void 0 && left.seq !== right.seq) return false;
			return previewsAgree(left.response, right.response);
		}
		/**
		* Longest prefix two outlines share as fork-inherited turns.
		*
		* The strict match covers whole copied turns; the final comparison covers the
		* turn a fork cut open — the child copied the assistant text written so far,
		* while the source's preview grew after the fork, so that one turn may carry a
		* longer preview on the source side.
		* @param left - one outline.
		* @param right - the other outline.
		* @returns the inherited turn count.
		*/
		function inheritedPrefix(left, right) {
			let shared = 0;
			while (shared < left.length && shared < right.length && sameInheritedTurn(left[shared], right[shared])) shared += 1;
			if (shared < left.length && shared < right.length && sameForkBoundaryTurn(left[shared], right[shared])) shared += 1;
			return shared;
		}
		/**
		* Infer the fork parent a listed Session's record no longer names.
		*
		* Current Harness builds fork each child as an independent Session: its header
		* is marked seeded but records no `parentSession`, and no event carries the
		* source id either. The child log still begins with a verbatim copy of the
		* source events — the same host-assigned turn numbers, the same `turn/start`
		* seqs, the same previews — which is exactly what the canvas draws, so the
		* lineage is recoverable from the turn outlines.
		*
		* A shared prefix is symmetric, so without further data this pass recovers a
		* parent rather than a direction the Host stopped storing: within one working
		* directory, each parentless Session hangs from the shortest Session that
		* covers its longest shared prefix, ties falling to the first id. That keeps a
		* fork family on one tree and every child branching from the turn its copied
		* prefix ends at, but the trunk is whichever chain is longest.
		*
		* Creation times remove the symmetry: a fork is cut from a log that already
		* existed, so its source was created earlier. When the Host seed read supplies
		* `createdAt` (`./lineage`), a Session can only hang from an older one, and the
		* nearest older Session that covers the cut is its parent. The earliest member
		* of a family then keeps the trunk — the intuitive direction — and the edges
		* are acyclic by construction.
		*
		* Sessions whose recorded parent is merely unlisted are left alone: their
		* header does name a parent, and guessing past it would misdraw pre-0.2 forks.
		* @param ids - listed Session ids.
		* @param byId - listed Session rows.
		* @param outlineOf - cached outline reader.
		* @param createdAtOf - creation time per Session, when the Host exposes it.
		* @param recordedForkOf - the plugin's observed fork source for one Session,
		*   when it has one; that exact edge is authoritative and never inferred over.
		* @returns inferred child -> parent edges; sessions with a recorded parent or a
		*   recorded fork edge are absent.
		*/
		function inferLineageParents(ids, byId, outlineOf, createdAtOf, recordedForkOf) {
			const inferred = /* @__PURE__ */ new Map();
			const children = [];
			const candidates = [];
			for (const id of ids) {
				const summary = byId[id];
				if (summary === void 0 || summary.origin === "subagent") continue;
				const outline = outlineOf(id);
				if (outline.missing || outline.entries.length === 0) continue;
				candidates.push(id);
				if (summary.parentId === void 0 && recordedForkOf(id) === void 0) children.push(id);
			}
			if (children.length === 0 || candidates.length < 2) return inferred;
			const sameDirectory = (left, right) => {
				const leftCwd = byId[left]?.cwd;
				const rightCwd = byId[right]?.cwd;
				return leftCwd === void 0 || rightCwd === void 0 || leftCwd === rightCwd;
			};
			const prefixTo = (left, right) => inheritedPrefix(outlineOf(left).entries, outlineOf(right).entries);
			const maySource = (child, candidate) => {
				const childCreated = createdAtOf(child);
				if (childCreated === void 0) return true;
				const candidateCreated = createdAtOf(candidate);
				if (candidateCreated === void 0) return false;
				return candidateCreated < childCreated;
			};
			const cutOf = /* @__PURE__ */ new Map();
			for (const id of children) {
				let cut = 0;
				for (const candidateId of candidates) {
					if (candidateId === id || !sameDirectory(id, candidateId)) continue;
					if (!maySource(id, candidateId)) continue;
					const shared = prefixTo(id, candidateId);
					if (shared > cut) cut = shared;
				}
				cutOf.set(id, cut);
			}
			const edgeOf = /* @__PURE__ */ new Map();
			const known = new Set(ids);
			for (const id of ids) {
				const parentId = byId[id]?.parentId ?? recordedForkOf(id);
				if (parentId !== void 0 && known.has(parentId)) edgeOf.set(id, parentId);
			}
			const reaches = (from, target) => {
				const seen = /* @__PURE__ */ new Set();
				let current = from;
				while (current !== void 0 && !seen.has(current)) {
					if (current === target) return true;
					seen.add(current);
					current = edgeOf.get(current);
				}
				return false;
			};
			const ordered = [...children].sort((left, right) => (cutOf.get(right) ?? 0) - (cutOf.get(left) ?? 0) || (left < right ? -1 : 1));
			for (const id of ordered) {
				const cut = cutOf.get(id) ?? 0;
				if (cut === 0) continue;
				const covering = [];
				for (const candidateId of candidates) {
					if (candidateId === id || !sameDirectory(id, candidateId)) continue;
					if (!maySource(id, candidateId)) continue;
					if (prefixTo(id, candidateId) !== cut) continue;
					covering.push(candidateId);
				}
				const childCreated = createdAtOf(id);
				covering.sort((left, right) => {
					if (childCreated !== void 0) {
						const leftCreated = createdAtOf(left);
						const rightCreated = createdAtOf(right);
						if (leftCreated !== void 0 && rightCreated !== void 0 && leftCreated !== rightCreated) return rightCreated - leftCreated;
					}
					const leftLength = outlineOf(left).entries.length;
					const rightLength = outlineOf(right).entries.length;
					return (rightLength > cut ? 1 : 0) - (leftLength > cut ? 1 : 0) || leftLength - rightLength || (left < right ? -1 : 1);
				});
				for (const parentId of covering) {
					if (reaches(parentId, id)) continue;
					inferred.set(id, parentId);
					edgeOf.set(id, parentId);
					break;
				}
			}
			return inferred;
		}
		/**
		* Collapse whitespace the way the Host's bounded preview does, for comparing a
		* loaded message with the turn prompt the outline already carries.
		* @param text - the raw message or preview.
		* @returns the normalised text.
		*/
		function normalizedMessageText(text) {
			return text.replace(/\s+/g, " ").trim();
		}
		/**
		* Whether one loaded human message is the turn's first prompt.
		*
		* The outline prompt is a bounded preview: it may be clipped with an ellipsis
		* and its whitespace is collapsed. A prefix comparison in either direction
		* keeps the full loaded message and the preview comparable without treating a
		* steering message as the prompt.
		* @param text - the loaded message text.
		* @param prompt - the outline's prompt preview.
		* @returns true when the message is the prompt.
		*/
		function matchesTurnPrompt(text, prompt) {
			const message = normalizedMessageText(text);
			const preview = normalizedMessageText(prompt).replace(/…$/, "");
			if (preview === "") return message === "";
			if (message === "") return false;
			const head = preview.slice(0, Math.min(24, preview.length));
			return message.startsWith(head) || preview.startsWith(message.slice(0, Math.min(24, message.length)));
		}
		/**
		* Group loaded human messages by the turn whose `turn/start` seq precedes them.
		*
		* Inherited turns are skipped: their nodes belong to the ancestor. The first
		* message of an own turn is the prompt the outline already carries; every later
		* message is a steering input and earns its own node.
		* @param plan - the Session's build plan.
		* @param messages - human messages from the Session's loaded event window.
		* @returns steering messages by outline index; absent turns have none.
		*/
		function turnMessagesFor(plan, messages) {
			const byTurn = /* @__PURE__ */ new Map();
			if (messages.length === 0) return byTurn;
			const sorted = [...messages].sort((left, right) => left.seq - right.seq);
			let turnIndex = -1;
			let cursor = 0;
			for (const message of sorted) {
				while (cursor < plan.outline.length) {
					const start = plan.outline[cursor]?.seq;
					if (start === void 0 || start > message.seq) break;
					turnIndex = cursor;
					cursor += 1;
				}
				if (turnIndex < plan.inheritedCount) continue;
				const list = byTurn.get(turnIndex);
				if (list === void 0) byTurn.set(turnIndex, [message]);
				else list.push(message);
			}
			for (const [index, list] of byTurn) {
				const entry = plan.outline[index];
				if (entry === void 0) continue;
				const first = list[0];
				if (first !== void 0 && matchesTurnPrompt(first.text, entry.prompt)) list.shift();
			}
			return byTurn;
		}
		/** Trees that grow rightward: depth along x, sibling bands down y. */
		const RIGHTWARD = {
			vertical: false,
			nodeAlong: 200,
			nodeAcross: 46,
			bandPitch: 62,
			bandSlack: 16,
			treeGap: 36
		};
		/** Trees that grow downward: depth along y, sibling bands across x. */
		const DOWNWARD = {
			vertical: true,
			nodeAlong: 46,
			nodeAcross: 200,
			bandPitch: 230,
			bandSlack: 30,
			treeGap: 36
		};
		/**
		* Place one box given its position and size on the growth and band axes.
		* @param axis - the direction in force.
		* @param along - position along the growth axis.
		* @param across - position across the growth axis.
		* @param alongSize - extent along the growth axis.
		* @param acrossSize - extent across the growth axis.
		* @returns the same rectangle in stage coordinates.
		*/
		function boxOf(axis, along, across, alongSize, acrossSize) {
			return axis.vertical ? {
				x: across,
				y: along,
				w: acrossSize,
				h: alongSize
			} : {
				x: along,
				y: across,
				w: alongSize,
				h: acrossSize
			};
		}
		/**
		* The middle of a card across the growth axis.
		* @param axis - the direction in force.
		* @param node - the placed card.
		* @returns the card's centre coordinate across the axis.
		*/
		function crossCentre(axis, node) {
			return axis.vertical ? node.x + 100 : node.y + 23;
		}
		/**
		* The card edge its children leave from.
		* @param axis - the direction in force.
		* @param node - the placed card.
		* @returns the coordinate along the growth axis.
		*/
		function farEdge(axis, node) {
			return axis.vertical ? node.y + 46 : node.x + 200;
		}
		/**
		* The card edge a child arrives at.
		* @param axis - the direction in force.
		* @param node - the placed card.
		* @returns the coordinate along the growth axis.
		*/
		function nearEdge(axis, node) {
			return axis.vertical ? node.y : node.x;
		}
		/**
		* The run from one turn to the next turn of the same Session. A centered parent
		* may sit between two fork branches, so the child can be in another band; the
		* line then runs diagonally instead of pretending both cards share a centre.
		* @param axis - the direction in force.
		* @param from - the parent card.
		* @param to - the child card.
		* @returns the path data.
		*/
		function chainPath(axis, from, to) {
			const x1 = axis.vertical ? crossCentre(axis, from) : farEdge(axis, from);
			const y1 = axis.vertical ? farEdge(axis, from) : crossCentre(axis, from);
			const x2 = axis.vertical ? crossCentre(axis, to) : nearEdge(axis, to);
			const y2 = axis.vertical ? nearEdge(axis, to) : crossCentre(axis, to);
			return "M " + x1 + " " + y1 + " L " + x2 + " " + y2;
		}
		/**
		* The bezier joining a node's far edge to a fork child's near edge.
		* @param axis - the direction in force.
		* @param from - the parent card.
		* @param to - the child card.
		* @returns the path data.
		*/
		function forkPath(axis, from, to) {
			const x1 = axis.vertical ? crossCentre(axis, from) : from.outAlong;
			const y1 = axis.vertical ? from.outAlong : crossCentre(axis, from);
			const x2 = axis.vertical ? crossCentre(axis, to) : nearEdge(axis, to);
			const y2 = axis.vertical ? nearEdge(axis, to) : crossCentre(axis, to);
			const bend = axis.vertical ? Math.max(18, (y2 - y1) / 2) : Math.max(18, (x2 - x1) / 2);
			return axis.vertical ? "M " + x1 + " " + y1 + " C " + x1 + " " + (y1 + bend) + " " + x2 + " " + (y2 - bend) + " " + x2 + " " + y2 : "M " + x1 + " " + y1 + " C " + (x1 + bend) + " " + y1 + " " + (x2 - bend) + " " + y2 + " " + x2 + " " + y2;
		}
		/**
		* Read a Session plan's head, which is always created before the plan is used.
		* @param plan - the plan.
		* @returns its head node.
		*/
		function headOf(plan) {
			const head = plan.headNode;
			if (head === void 0) throw new Error("session plan has no head: " + plan.id);
			return head;
		}
		/**
		* The nearest defined outline node at or before one index.
		* @param plan - the Session whose outline map to scan.
		* @param index - the outline index to start from.
		* @returns the nearest node, or `undefined` when the prefix starts hidden.
		*/
		function nearestNodeAtOrBefore(plan, index) {
			let cursor = Math.min(index, plan.nodeByIndex.length - 1);
			while (cursor >= 0) {
				const node = plan.nodeByIndex[cursor];
				if (node !== void 0) return node;
				cursor -= 1;
			}
		}
		/**
		* Build the canvas: turn nodes, session head chips, folded runs and edges.
		* @param ids - listed Session ids in host order.
		* @param byId - listed Session summaries.
		* @param workspaces - Workspace membership, for tree order and captions.
		* @param hideSubagents - whether subagent-origin Sessions are filtered out.
		* @param foldRuns - whether long straight runs collapse their middle stretch.
		* @param expandedRuns - run keys the reader has expanded.
		* @param scopeSessionId - when given, draw only this Session's own tree; an id
		* the row map does not carry is ignored and every listed Session is drawn.
		* @param direction - which way the trees grow.
		* @param messagesBySession - human messages from the loaded event windows of the
		* current Session and its ancestors; turns outside those windows keep one node.
		* @param createdAtById - creation times from the Host seed read; empty when the
		* composition or an older Host does not expose them.
		* @param forkParents - exact fork edges the plugin's browser half observed and
		* the Host ledger kept; empty when the Host route is unavailable.
		* @returns the positioned graph.
		*/
		function buildGraph(ids, byId, workspaces, hideSubagents, foldRuns, expandedRuns, scopeSessionId, direction, messagesBySession = {}, createdAtById = {}, forkParents = {}) {
			const outlineCache = /* @__PURE__ */ new Map();
			const outlineOfSession = (id) => {
				if (id === void 0) return {
					entries: [],
					missing: true
				};
				const cached = outlineCache.get(id);
				if (cached !== void 0) return cached;
				const value = outlineFor(byId[id]);
				outlineCache.set(id, value);
				return value;
			};
			const mappedParentOf = (id) => {
				const parentId = forkParents[id];
				if (parentId === void 0 || parentId === id || byId[parentId] === void 0) return void 0;
				return parentId;
			};
			const inferredParents = inferLineageParents(ids, byId, outlineOfSession, (id) => createdAtById[id], (id) => byId[id]?.parentId === void 0 ? mappedParentOf(id) : void 0);
			const lineageParentIdOf = (id) => {
				return byId[id]?.parentId ?? mappedParentOf(id) ?? inferredParents.get(id);
			};
			const lineageRootOf = (id) => {
				const seen = /* @__PURE__ */ new Set();
				seen.add(id);
				let current = id;
				let parentId = lineageParentIdOf(current);
				while (parentId !== void 0 && byId[parentId] !== void 0 && !seen.has(parentId)) {
					seen.add(parentId);
					current = parentId;
					parentId = lineageParentIdOf(current);
				}
				return current;
			};
			let drawnIds = ids;
			let scopeId;
			if (scopeSessionId !== void 0 && byId[scopeSessionId] !== void 0) {
				const root = lineageRootOf(scopeSessionId);
				const members = ids.filter((id) => lineageRootOf(id) === root);
				if (members.length > 0) {
					drawnIds = members;
					scopeId = scopeSessionId;
				}
			}
			const candidateIds = [];
			for (const id of drawnIds) {
				const summary = byId[id];
				if (summary === void 0) continue;
				if (hideSubagents && summary.origin === "subagent") continue;
				candidateIds.push(id);
			}
			const plans = /* @__PURE__ */ new Map();
			const planOrder = [];
			for (const id of candidateIds) {
				const summary = byId[id];
				if (summary === void 0) continue;
				const outline = outlineOfSession(id);
				const mappedParentId = summary.parentId === void 0 ? mappedParentOf(id) : void 0;
				const inferredParentId = summary.parentId === void 0 && mappedParentId === void 0 ? inferredParents.get(id) : void 0;
				const plan = {
					id,
					summary,
					title: sessionLabel(summary, id),
					outline: outline.entries,
					outlineMissing: outline.missing,
					directParentId: summary.parentId ?? mappedParentId ?? inferredParentId,
					prefixLinked: mappedParentId !== void 0 || inferredParentId !== void 0,
					hostedParent: void 0,
					inheritedCount: 0,
					hiddenInherited: 0,
					ownCount: 0,
					headNode: void 0,
					ownNodes: [],
					nodeByIndex: [],
					inheritedNodeIds: [],
					ordinal: 0,
					tone: toneOf(id),
					tailAnchor: void 0,
					inboundKind: "fork",
					children: []
				};
				plans.set(id, plan);
				planOrder.push(plan);
			}
			const hostedParentIdFor = (id) => {
				const seen = /* @__PURE__ */ new Set();
				seen.add(id);
				let parentId = lineageParentIdOf(id);
				while (parentId !== void 0) {
					if (seen.has(parentId)) return void 0;
					seen.add(parentId);
					if (plans.has(parentId)) return parentId;
					if (byId[parentId] === void 0) return void 0;
					parentId = lineageParentIdOf(parentId);
				}
			};
			const rootPlans = [];
			for (const plan of planOrder) {
				const hostedId = hostedParentIdFor(plan.id);
				const hosted = hostedId === void 0 ? void 0 : plans.get(hostedId);
				plan.hostedParent = hosted;
				if (hosted === void 0) rootPlans.push(plan);
				else hosted.children.push(plan);
			}
			const groupRank = {};
			for (const [group, workspace] of workspaces.entries()) for (const member of workspace.sessionIds) if (groupRank[member] === void 0) groupRank[member] = group;
			const rankOf = (id) => {
				const rank = groupRank[id];
				return rank === void 0 ? workspaces.length : rank;
			};
			rootPlans.sort((left, right) => {
				const groupLeft = rankOf(left.id);
				const groupRight = rankOf(right.id);
				if (groupLeft !== groupRight) return groupLeft - groupRight;
				const updatedLeft = typeof left.summary.updatedAt === "number" ? left.summary.updatedAt : 0;
				const updatedRight = typeof right.summary.updatedAt === "number" ? right.summary.updatedAt : 0;
				if (updatedLeft !== updatedRight) return updatedRight - updatedLeft;
				return left.id < right.id ? -1 : 1;
			});
			const ordered = [];
			const visitedSessions = /* @__PURE__ */ new Set();
			let ordinal = 0;
			const visitSession = (plan) => {
				if (visitedSessions.has(plan.id)) return;
				visitedSessions.add(plan.id);
				ordinal += 1;
				plan.ordinal = ordinal;
				ordered.push(plan);
				for (const child of plan.children) visitSession(child);
			};
			for (const root of rootPlans) visitSession(root);
			for (const plan of planOrder) visitSession(plan);
			const usedNodeIds = /* @__PURE__ */ new Set();
			const turnNodeId = (sessionId, entry, index) => {
				let id = "turn:" + sessionId + ":" + String(entry.turn);
				if (usedNodeIds.has(id)) id = id + ":" + String(index);
				usedNodeIds.add(id);
				return id;
			};
			const headChipId = (sessionId) => {
				const id = "head:" + sessionId;
				usedNodeIds.add(id);
				return id;
			};
			const turnMessageNodeId = (sessionId, turn, seq, turnIndex) => {
				let id = "turn:" + sessionId + ":" + String(turn) + ":msg:" + String(seq);
				if (usedNodeIds.has(id)) id = id + ":" + String(turnIndex);
				usedNodeIds.add(id);
				return id;
			};
			const allNodes = [];
			const forkChildrenOf = {};
			const processed = /* @__PURE__ */ new Set();
			let turnCount = 0;
			for (const plan of ordered) {
				const directParent = plan.directParentId === void 0 ? void 0 : plans.get(plan.directParentId);
				const directParentReady = directParent === void 0 || processed.has(directParent.id);
				let inheritedCount = 0;
				if (plan.directParentId !== void 0 && plan.directParentId !== plan.id && directParentReady) {
					const parentOutline = outlineOfSession(plan.directParentId);
					inheritedCount = plan.prefixLinked ? inheritedPrefix(plan.outline, parentOutline.entries) : commonPrefix(plan.outline, parentOutline.entries);
				}
				plan.inheritedCount = inheritedCount;
				plan.ownCount = plan.outline.length - inheritedCount;
				const ownNodes = [];
				plan.nodeByIndex = new Array(plan.outline.length);
				const messagesByTurn = turnMessagesFor(plan, messagesBySession[plan.id] ?? []);
				const makeTurnNode = (id, turn, prompt, response, isHead) => ({
					id,
					kind: "turn",
					sessionId: plan.id,
					turn,
					prompt,
					response,
					isHead,
					forkCount: 0,
					parentId: void 0,
					hiddenInherited: 0,
					outlineMissing: false,
					band: 0,
					x: 0,
					y: 0,
					outAlong: 0
				});
				for (let index = inheritedCount; index < plan.outline.length; index += 1) {
					const entry = plan.outline[index];
					if (entry === void 0) continue;
					const turnNodes = [makeTurnNode(turnNodeId(plan.id, entry, index), entry.turn, entry.prompt, entry.response, index === inheritedCount)];
					for (const message of messagesByTurn.get(index) ?? []) turnNodes.push(makeTurnNode(turnMessageNodeId(plan.id, entry.turn, message.seq, index), entry.turn, message.text, "", false));
					for (const node of turnNodes) ownNodes.push(node);
					const last = turnNodes[turnNodes.length - 1];
					if (last !== void 0) plan.nodeByIndex[index] = last;
					turnCount += 1;
				}
				plan.ownNodes = ownNodes;
				let head;
				const firstOwn = ownNodes[0];
				if (firstOwn !== void 0) head = firstOwn;
				else {
					head = {
						id: headChipId(plan.id),
						kind: "head",
						sessionId: plan.id,
						turn: null,
						prompt: "",
						response: "",
						isHead: true,
						forkCount: 0,
						parentId: void 0,
						hiddenInherited: 0,
						outlineMissing: plan.outlineMissing,
						band: 0,
						x: 0,
						y: 0,
						outAlong: 0
					};
					allNodes.push(head);
				}
				plan.headNode = head;
				allNodes.push(...ownNodes);
				const hosted = plan.hostedParent;
				const hiddenDirectParent = plan.directParentId !== void 0 && plan.directParentId !== plan.id && directParent === void 0;
				const sharedWithHosted = hiddenDirectParent && hosted !== void 0 ? commonPrefix(plan.outline, hosted.outline) : 0;
				for (let index = 0; index < inheritedCount; index += 1) {
					let mapped;
					if (directParent !== void 0 && processed.has(directParent.id)) mapped = directParent.nodeByIndex[index];
					else if (hiddenDirectParent && hosted !== void 0 && index < sharedWithHosted) mapped = hosted.nodeByIndex[index];
					if (mapped !== void 0) plan.nodeByIndex[index] = mapped;
				}
				const inheritedIds = [];
				const seenIds = /* @__PURE__ */ new Set();
				let hiddenInherited = 0;
				for (let index = 0; index < inheritedCount; index += 1) {
					const node = plan.nodeByIndex[index];
					if (node === void 0) {
						hiddenInherited += 1;
						continue;
					}
					if (!seenIds.has(node.id)) {
						seenIds.add(node.id);
						inheritedIds.push(node.id);
					}
				}
				plan.hiddenInherited = hiddenInherited;
				plan.inheritedNodeIds = inheritedIds;
				head.hiddenInherited = hiddenInherited;
				let attach;
				if (directParent !== void 0 && processed.has(directParent.id)) {
					const parentHead = headOf(directParent);
					if (directParent.ownCount === 0) attach = parentHead;
					else if (plan.summary.origin === "subagent" && inheritedCount === 0) attach = directParent.tailAnchor ?? parentHead;
					else attach = nearestNodeAtOrBefore(directParent, inheritedCount - 1) ?? parentHead;
				} else if (hiddenDirectParent && hosted !== void 0 && processed.has(hosted.id)) {
					const hostedHead = headOf(hosted);
					if (hosted.ownCount === 0) attach = hostedHead;
					else attach = nearestNodeAtOrBefore(hosted, sharedWithHosted - 1) ?? hostedHead;
				}
				if (attach !== void 0) {
					head.parentId = attach.id;
					attach.forkCount += 1;
					const siblings = forkChildrenOf[attach.id];
					if (siblings === void 0) forkChildrenOf[attach.id] = [head];
					else siblings.push(head);
					plan.inboundKind = plan.summary.origin === "subagent" ? "sub" : "fork";
				} else plan.inboundKind = plan.summary.origin === "subagent" ? "sub" : "fork";
				plan.tailAnchor = ownNodes[ownNodes.length - 1] ?? head;
				processed.add(plan.id);
			}
			const axis = direction === "vertical" ? DOWNWARD : RIGHTWARD;
			const markerAlong = axis.vertical ? 22 : 96;
			const markerAcross = axis.vertical ? 96 : 22;
			const runGap = Math.max(36, markerAlong + 16);
			const hiddenNodes = /* @__PURE__ */ new Set();
			const folds = [];
			const foldByHead = {};
			const runKeyOf = (node) => "run:" + node.id;
			for (const plan of ordered) {
				const own = plan.ownNodes;
				let start = 0;
				while (start < own.length) {
					const first = own[start];
					if (first === void 0) break;
					let end = start;
					while (end + 1 < own.length) {
						const current = own[end];
						if (current === void 0) break;
						if ((forkChildrenOf[current.id]?.length ?? 0) > 0) break;
						end += 1;
					}
					const length = end - start + 1;
					const runKey = runKeyOf(first);
					if (foldRuns && length > 8 && !expandedRuns.has(runKey)) {
						const keepHead = Math.min(2, length);
						const keepTail = Math.min(1, Math.max(0, length - keepHead));
						const visibleHeadIndex = start + keepHead - 1;
						const visibleTailIndex = end - keepTail + 1;
						const visibleHead = own[visibleHeadIndex];
						const visibleTail = own[visibleTailIndex];
						const hiddenCount = length - keepHead - keepTail;
						if (visibleHead !== void 0 && visibleTail !== void 0 && visibleHead !== visibleTail && hiddenCount > 0) {
							for (let index = start + keepHead; index < visibleTailIndex; index += 1) {
								const node = own[index];
								if (node !== void 0) hiddenNodes.add(node.id);
							}
							const fold = {
								runKey,
								count: hiddenCount,
								head: visibleHead,
								tail: visibleTail,
								gap: runGap
							};
							folds.push(fold);
							foldByHead[visibleHead.id] = fold;
						}
					}
					start = end + 1;
				}
			}
			const visibleOwnBySession = /* @__PURE__ */ new Map();
			const visibleChainOf = /* @__PURE__ */ new Map();
			const chainGapOf = /* @__PURE__ */ new Map();
			for (const plan of ordered) {
				const visible = plan.ownNodes.filter((node) => !hiddenNodes.has(node.id));
				visibleOwnBySession.set(plan.id, visible);
				for (let index = 0; index + 1 < visible.length; index += 1) {
					const from = visible[index];
					const to = visible[index + 1];
					if (from === void 0 || to === void 0) continue;
					visibleChainOf.set(from.id, to);
					chainGapOf.set(from.id, foldByHead[from.id] === void 0 ? 36 : runGap);
				}
			}
			const visibleNodes = allNodes.filter((node) => !hiddenNodes.has(node.id));
			const visibleNodesById = /* @__PURE__ */ new Map();
			for (const node of visibleNodes) visibleNodesById.set(node.id, node);
			const layoutRoots = ordered.filter((plan) => headOf(plan).parentId === void 0);
			if (layoutRoots.length === 0 && ordered.length > 0) {
				const promoted = ordered[0];
				if (promoted !== void 0) {
					const head = headOf(promoted);
					const parentId = head.parentId;
					if (parentId !== void 0) {
						const parent = visibleNodesById.get(parentId);
						if (parent !== void 0) {
							parent.forkCount = Math.max(0, parent.forkCount - 1);
							const siblings = forkChildrenOf[parent.id];
							if (siblings !== void 0) {
								const index = siblings.indexOf(head);
								if (index >= 0) siblings.splice(index, 1);
							}
						}
						head.parentId = void 0;
					}
					layoutRoots.push(promoted);
				}
			}
			const edges = [];
			const markers = [];
			const captions = [];
			let treeCursor = 0;
			let alongMax = 0;
			let treeIndex = 0;
			for (const plan of layoutRoots) {
				const root = headOf(plan);
				let bandCursor = 0;
				const visitedBands = /* @__PURE__ */ new Set();
				const assignBands = (node) => {
					if (visitedBands.has(node.id)) return;
					visitedBands.add(node.id);
					const chain = visibleChainOf.get(node.id);
					const forks = forkChildrenOf[node.id] ?? [];
					const children = [];
					if (chain !== void 0) {
						const before = Math.floor(forks.length / 2);
						for (let index = 0; index < before; index += 1) {
							const fork = forks[index];
							if (fork !== void 0) children.push(fork);
						}
						children.push(chain);
						for (let index = before; index < forks.length; index += 1) {
							const fork = forks[index];
							if (fork !== void 0) children.push(fork);
						}
					} else for (const fork of forks) children.push(fork);
					for (const child of children) assignBands(child);
					if (children.length === 0) {
						node.band = bandCursor;
						bandCursor += 1;
						return;
					}
					const first = children[0];
					const last = children[children.length - 1];
					if (first !== void 0 && last !== void 0) node.band = (first.band + last.band) / 2;
				};
				assignBands(root);
				const acrossBase = axis.vertical ? treeCursor : treeCursor + 24;
				const alongStart = axis.vertical ? 24 : 28;
				const placed = /* @__PURE__ */ new Set();
				const place = (node, along) => {
					if (placed.has(node.id)) return;
					placed.add(node.id);
					const across = acrossBase + node.band * axis.bandPitch;
					const box = boxOf(axis, along, across, axis.nodeAlong, axis.nodeAcross);
					node.x = box.x;
					node.y = box.y;
					node.outAlong = along + axis.nodeAlong;
					if (node.outAlong > alongMax) alongMax = node.outAlong;
					const chain = visibleChainOf.get(node.id);
					if (chain !== void 0) {
						const gap = chainGapOf.get(node.id) ?? 36;
						place(chain, node.outAlong + gap);
					}
					const forks = forkChildrenOf[node.id] ?? [];
					for (const fork of forks) place(fork, node.outAlong + 36);
				};
				place(root, alongStart);
				const owner = workspaces.find((item) => item.sessionIds.indexOf(plan.id) >= 0);
				const ownerTitle = owner === void 0 ? "" : String(owner.title || owner.path);
				captions.push({
					key: "caption-" + plan.id,
					x: axis.vertical ? treeCursor : 28,
					y: axis.vertical ? 0 : treeCursor,
					text: "会话树 " + String(treeIndex + 1) + (ownerTitle === "" ? " · 未归属工作区" : " · " + ownerTitle)
				});
				treeIndex += 1;
				treeCursor = acrossBase + bandCursor * axis.bandPitch - axis.bandSlack + axis.treeGap;
			}
			for (const fold of folds) {
				const node = fold.head;
				const centre = crossCentre(axis, node);
				const box = boxOf(axis, node.outAlong + (fold.gap - markerAlong) / 2, centre - markerAcross / 2, markerAlong, markerAcross);
				markers.push({
					id: "marker:" + fold.runKey,
					kind: "run",
					runKey: fold.runKey,
					count: fold.count,
					x: box.x,
					y: box.y
				});
			}
			for (const plan of ordered) {
				const visible = visibleOwnBySession.get(plan.id) ?? [];
				for (let index = 0; index + 1 < visible.length; index += 1) {
					const from = visible[index];
					const to = visible[index + 1];
					if (from === void 0 || to === void 0) continue;
					edges.push({
						key: "chain:" + from.id + ">" + to.id,
						kind: "chain",
						d: chainPath(axis, from, to)
					});
				}
			}
			for (const plan of ordered) {
				const head = headOf(plan);
				if (head.parentId === void 0) continue;
				const parent = visibleNodesById.get(head.parentId);
				if (parent === void 0) continue;
				edges.push({
					key: plan.inboundKind + ":" + parent.id + ">" + head.id,
					kind: plan.inboundKind,
					d: forkPath(axis, parent, head)
				});
			}
			const sessions = [];
			const sessionsById = {};
			for (const plan of ordered) {
				const head = headOf(plan);
				const visibleOwn = visibleOwnBySession.get(plan.id) ?? [];
				const parentSummary = plan.directParentId === void 0 ? void 0 : byId[plan.directParentId];
				const session = {
					id: plan.id,
					title: plan.title,
					ordinal: plan.ordinal,
					tone: plan.tone,
					parentSessionId: plan.directParentId,
					parentTitle: plan.directParentId === void 0 ? void 0 : sessionLabel(parentSummary, plan.directParentId),
					running: plan.summary.running === true,
					completed: plan.summary.completed === true,
					subagent: plan.summary.origin === "subagent",
					inheritedCount: plan.inheritedCount,
					ownCount: plan.ownCount,
					outlineMissing: plan.outlineMissing,
					hiddenInherited: plan.hiddenInherited,
					headNodeId: head.id,
					ownNodeIds: visibleOwn.map((node) => node.id),
					inheritedNodeIds: plan.inheritedNodeIds.filter((id) => !hiddenNodes.has(id))
				};
				sessions.push(session);
				sessionsById[session.id] = session;
			}
			return {
				nodes: visibleNodes,
				sessions,
				sessionsById,
				edges,
				markers,
				captions,
				sessionCount: sessions.length,
				turnCount,
				treeCount: layoutRoots.length,
				width: Math.max(axis.vertical ? treeCursor - axis.treeGap : alongMax, 0) + 56,
				height: Math.max(axis.vertical ? alongMax : treeCursor - axis.treeGap, 0) + 56,
				scopeSessionId: scopeId
			};
		}
		// src/session-map/gesture.ts
		/**
		* 画布的手势计算。
		*
		* 平移、捏合缩放、双击缩放都换算成“缩放 + 平移”三个数，这样工具栏按钮、滚轮与手指走同一套状态。所有函数都是纯函数：触摸状态机在视图组件里，这里只保证几何正确。
		*
		* 坐标约定：点与视图的 x / y 都在面板的内部坐标系里（相对面板左上角），缩放围绕给定点进行，该点下面的画布内容保持不动。
		*
		* @module dsh-session-map/session-map/gesture
		*/
		/** 两指之间的距离。 */
		function pointerDistance(a, b) {
			return Math.hypot(a.x - b.x, a.y - b.y);
		}
		/** 两指的中点。 */
		function pointerCenter(a, b) {
			return {
				x: (a.x + b.x) / 2,
				y: (a.y + b.y) / 2
			};
		}
		/**
		* 围绕一个点缩放视图：该点下面的画布内容保持不动。
		* @param view - 缩放前的视图。
		* @param point - 缩放围绕的点，面板坐标。
		* @param zoom - 目标缩放比例，会被夹到画布允许的范围。
		* @returns 缩放后的视图。
		*/
		function zoomAround(view, point, zoom) {
			const next = clampNumber(zoom, MIN_ZOOM, MAX_ZOOM);
			if (next === view.zoom) return view;
			const ratio = next / view.zoom;
			return {
				zoom: next,
				x: point.x - (point.x - view.x) * ratio,
				y: point.y - (point.y - view.y) * ratio
			};
		}
		/**
		* 捏合过程中的视图。
		*
		* 两指中点从起点移到当前位置时，要点下面的内容跟着手指走：先按距离比例缩放，再把起点中点对应的画布点平移到当前中点。
		* @param start - 捏合开始时的两指状态与视图。
		* @param center - 当前两指中点，面板坐标。
		* @param distance - 当前两指距离。
		* @returns 捏合后的视图。
		*/
		function pinchView(start, center, distance) {
			const ratio = start.distance <= 0 ? 1 : distance / start.distance;
			const zoom = clampNumber(start.view.zoom * ratio, MIN_ZOOM, MAX_ZOOM);
			const applied = zoom / start.view.zoom;
			return {
				zoom,
				x: center.x - (start.center.x - start.view.x) * applied,
				y: center.y - (start.center.y - start.view.y) * applied
			};
		}
		/**
		* 双击缩放：未到 120% 时在落点处放大到 120%，已经到了就回到 100%。
		* @param view - 当前视图。
		* @param point - 双击落点，面板坐标。
		* @returns 双击后的视图。
		*/
		function doubleTapView(view, point) {
			return zoomAround(view, point, view.zoom >= 1.68 ? BASE_ZOOM : BASE_ZOOM * 1.2);
		}
		/**
		* 两次点按是否构成连击。
		* @param previous - 上一次点按的时间与位置，没有则为 null。
		* @param time - 本次点按的时间，单位毫秒。
		* @param point - 本次点按的位置，面板坐标。
		* @returns 构成连击时为 true。
		*/
		function isDoubleTap(previous, time, point) {
			if (previous === null) return false;
			if (time - previous.time > 300) return false;
			return Math.hypot(point.x - previous.point.x, point.y - previous.point.y) <= 24;
		}
		// src/session-map/layout.ts
		/**
		* 会话图谱工具条的分档。
		*
		* 工具条在桌面上是一整行；面板窄于 {@link MAP_COMPACT_MIN} 时折成三行以上，画布高度被吃掉，所以窄档把开关与次要动作收进一个弹出面板，只留范围切换与缩放。
		*
		* @module dsh-session-map/session-map/layout
		*/
		/**
		* 按面板宽度选工具条排法。
		* @param width - 面板根节点的宽度，单位像素。
		* @returns `compact` 表示收起开关与次要动作。
		*/
		function mapToolbarMode(width) {
			return width < 640 ? "compact" : "full";
		}
		// src/session-map/lineage.ts
		/**
		* Shared wire contract for the fork-lineage seed read, plus the browser read.
		*
		* A current Harness forks each child into an independent seeded Session and
		* records no parent Session, so the canvas recovers a family from the turn
		* prefix a child copied. That prefix match is symmetric; the only datum that
		* tells a source from its children is the seed metadata the Host already holds:
		* the child was created after the Session it was cut from. The Host half
		* (`./host-lineage`) answers that metadata for every listed Session, and this
		* module owns its route, its wire shape, and the page-lifetime read.
		*
		* The read is optional on both sides: a composition without the Host route, or
		* a page whose request fails, answers an empty map and the canvas keeps the
		* direction-free trunk choice. That is also what older Harness builds get, so
		* nothing here can break a map that worked before.
		*
		* @module dsh-session-map/session-map/lineage
		*/
		/** Route family shared by the Host half and this browser read. */
		const SESSION_LINEAGE_ROUTE = "/plugin-session-lineage";
		/**
		* Extract `createdAt` values from one unknown route body.
		*
		* Every field is re-checked: the response is wire data, and a truncated or
		* foreign body must degrade to "no direction data" instead of throwing.
		* @param value - parsed response body.
		* @returns creation times by Session id; empty when the body carries none.
		*/
		function createdAtFromLineage(value) {
			const envelope = typeof value === "object" && value !== null ? value : void 0;
			const sessions = envelope === void 0 ? void 0 : envelope.sessions;
			if (!Array.isArray(sessions)) return {};
			const createdAt = {};
			for (const raw of sessions) {
				if (typeof raw !== "object" || raw === null) continue;
				const id = raw.id;
				const time = raw.createdAt;
				if (typeof id !== "string" || id === "" || typeof time !== "number" || !Number.isFinite(time)) continue;
				createdAt[id] = time;
			}
			return createdAt;
		}
		/** Successful read kept for the life of the page; a failure is not cached. */
		let loaded;
		/** One in-flight read shared by every mounted canvas. */
		let inflight;
		/**
		* Read the seed metadata of every listed Session, once per page.
		*
		* The canvas recovers a trunk only while this data is present, so a missing
		* route, an old Host, or a transport failure resolves to an empty map and lets
		* the direction-free path run. A successful answer is cached because session
		* creation times never change; a failure stays uncached so the next canvas that
		* mounts retries.
		* @returns creation times by Session id, or an empty map when unavailable.
		*/
		function loadSessionCreatedAt() {
			if (loaded !== void 0) return Promise.resolve(loaded);
			if (inflight !== void 0) return inflight;
			const request = (async () => {
				try {
					const response = await fetch(new URL(`${SESSION_LINEAGE_ROUTE}/state`, document.baseURI), {
						method: "GET",
						headers: { accept: "application/json" }
					});
					if (!response.ok) return {};
					const createdAt = createdAtFromLineage(await response.json());
					if (Object.keys(createdAt).length > 0) loaded = createdAt;
					return createdAt;
				} catch {
					return {};
				} finally {
					inflight = void 0;
				}
			})();
			inflight = request;
			return request;
		}
		// src/session-map/views.ts
		/**
		* The three View bodies: the plain Session overview (Conversation tab and
		* right-column tab), the launcher button, and the turn-tree canvas factory.
		*
		* They receive everything through their composed props and a {@link
		* SessionMapRuntime}; `ctx` never crosses this boundary, so a body can be
		* rendered by a test or by the slot renderer without a runtime.
		*
		* @module dsh-session-map/session-map/views
		*/
		const KEYBOARD_GLYPH = react.createElement("svg", {
			width: 14,
			height: 14,
			viewBox: "0 0 16 16",
			"aria-hidden": "true",
			focusable: "false"
		}, react.createElement("rect", {
			x: 1,
			y: 3.5,
			width: 14,
			height: 9,
			rx: 2,
			fill: "none",
			stroke: "currentColor",
			strokeWidth: 1.2
		}), react.createElement("path", {
			d: "M3.5 6.5h1M6 6.5h1M8.5 6.5h1M11 6.5h1.5M4 9.5h8",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: 1.2,
			strokeLinecap: "round"
		}));
		/**
		* The scope a canvas opens in before the reader picks one.
		*
		* A reader arrives with one Session in mind — the one the app is showing — so
		* the canvas opens on that Session's tree instead of on the whole map. The
		* toolbar switch is how the whole map is asked for.
		*/
		const DEFAULT_MAP_SCOPE = "current";
		/**
		* Which way a canvas lays its trees out before the reader picks.
		*
		* A fork reads as a descent: the turn being read sits under the inherited turns
		* it came from, and its own branches hang below it. The toolbar switch is how the
		* older left-to-right layout is asked for.
		*/
		const DEFAULT_MAP_DIRECTION = "vertical";
		/**
		* Resolve the Session the app is showing, for one seat.
		*
		* A build that publishes `current` on the list snapshot is trusted first. The
		* 0.1.7 snapshot carries only `{ ids, byId, phase, projectionsBySession }`, so
		* the row the main view retains answers instead — the same derivation every
		* shipped package uses. The seat's own Session is the last resort, which is what
		* a right column bound to a Session reports while nothing holds a main view.
		*
		* Without this the id was simply `undefined`, which silently degraded every
		* "current" answer: no card drew the current ring, and {@link
		* SessionMapView}'s placement and 定位当前 both fell through to fitting the whole
		* graph instead of centering on the Session being read.
		* @param state - the Session list snapshot.
		* @param sessionId - the Session this seat is drawing.
		* @returns the foreground Session id, or `undefined` when none can be named.
		*/
		function foregroundSessionId(state, sessionId) {
			return state.current ?? mainSessionId(state.byId) ?? sessionId;
		}
		/**
		* Classify one drawn Session's outline.
		*
		* The Session list of the current builds is a summary and deliberately omits
		* `turnOutline` (the projection unit marks it summary-excluded), so a listed
		* cold Session's row cannot answer it. The canvas therefore reads the
		* controller's shared projection store, which `refreshProjections` fills; this
		* classifier keeps "no key yet, a read is running" apart from "no key, the read
		* finished without one", so the bar can say "reading" instead of "missing".
		* @param missing - whether the graph built without an outline for this Session.
		* @param snapshot - the shared projection read, when the list publishes one.
		* @param canRefresh - whether the host exposes a projection read at all.
		* @returns the outline's read state.
		*/
		function outlineReadStateOf(missing, snapshot, canRefresh) {
			if (!missing) return "loaded";
			if (Array.isArray(snapshot?.values.turnOutline)) return "loaded";
			if (snapshot?.state === "error") return "failed";
			if (snapshot?.state === "ready" || snapshot?.state === "migration-required") return "absent";
			return canRefresh ? "loading" : "absent";
		}
		/**
		* The drawn Sessions whose outline the canvas should ask for next.
		*
		* A Session already asked for is left alone even while its key stays absent, so
		* a read that cannot produce a key never becomes a loop; the retry control
		* re-arms those explicitly. A read the controller already reports as running or
		* failed is skipped for the same reason.
		* @param sessions - the graph's drawn Sessions.
		* @param projections - the list's shared projection reads.
		* @param requested - Session ids already asked for in this mount.
		* @param retry - whether to re-read Sessions whose last read failed.
		* @returns the Session ids to read, in canvas order.
		*/
		function outlineRefreshQueue(sessions, projections, requested, retry = false) {
			const queue = [];
			for (const session of sessions) {
				if (!session.outlineMissing || requested.has(session.id)) continue;
				const state = projections?.[session.id]?.state;
				if (state === "loading") continue;
				if (state === "error" && !retry) continue;
				queue.push(session.id);
			}
			return queue;
		}
		/**
		* Forget reads whose projection store a reconnect discarded.
		*
		* A new Host generation clears every shared projection store and its load
		* state. A Session asked for before the reconnect then comes back as an idle
		* store without the outline, so the canvas re-arms it instead of leaving it
		* blank forever.
		* @param requested - Session ids already asked for in this mount; mutated.
		* @param projections - the list's shared projection reads.
		*/
		function rearmDiscardedOutlines(requested, projections) {
			for (const id of [...requested]) {
				const snapshot = projections?.[id];
				if (snapshot !== void 0 && snapshot.state === "idle" && snapshot.values.turnOutline === void 0) requested.delete(id);
			}
		}
		/** How many outline reads the canvas runs at once; waves keep the bar responsive. */
		const OUTLINE_READ_CONCURRENCY = 4;
		/** Whether a listed row already carries the turn outline the canvas draws from. */
		function hasRowOutline(summary) {
			return Array.isArray(summary?.projectionValues?.turnOutline);
		}
		/**
		* Session ids whose outlines the canvas reads to recover the trees.
		*
		* A fork no longer records the Session it was cut from, so lineage is recovered
		* by comparing copied turn prefixes across Sessions (see `graph.ts`). That
		* comparison needs the outline of every Session that can be a relative, not
		* only of the Sessions already drawn: reading the drawn set alone would keep a
		* parentless fork a tree of its own. A fork inherits the source directory and
		* Workspace, so the current Session's tree is recoverable from its Workspace's
		* rows; the whole-list scope reads every listed Session.
		* @param scope - which Sessions the canvas draws.
		* @param currentSessionId - the Session the canvas is opened on.
		* @param ids - listed Session ids.
		* @param byId - listed Session rows.
		* @param workspaces - Workspace membership.
		* @param hideSubagents - whether subagent-origin rows are filtered from the canvas.
		* @returns the ids to load outlines for.
		*/
		function lineageScanSessionIds(scope, currentSessionId, ids, byId, workspaces, hideSubagents) {
			if (scope === "all" || currentSessionId === void 0) return hideSubagents ? ids.filter((id) => byId[id]?.origin !== "subagent") : ids;
			const known = new Set(ids);
			const scoped = [];
			const seen = /* @__PURE__ */ new Set();
			const add = (id) => {
				if (!known.has(id) || seen.has(id)) return;
				seen.add(id);
				scoped.push(id);
			};
			const workspace = workspaces.find((group) => group.sessionIds.includes(currentSessionId));
			if (workspace === void 0) {
				for (const id of ancestorSessionIds(currentSessionId, byId)) add(id);
				if (scoped.length > 0) return scoped;
				return hideSubagents ? ids.filter((id) => byId[id]?.origin !== "subagent") : ids;
			}
			for (const id of workspace.sessionIds) add(id);
			let grew = true;
			while (grew) {
				grew = false;
				for (const id of ids) {
					if (seen.has(id)) continue;
					if (hideSubagents && byId[id]?.origin === "subagent") continue;
					const parentId = byId[id]?.parentId;
					if (parentId === void 0 || !seen.has(parentId)) continue;
					add(id);
					grew = true;
				}
			}
			return scoped;
		}
		/**
		* One overview card.
		* @param key - React key.
		* @param label - the card's caption.
		* @param value - the formatted figure.
		* @returns the card element.
		*/
		function card(key, label, value) {
			return react.createElement("div", {
				className: "dsv-ov__card",
				key
			}, react.createElement("div", { className: "dsv-ov__cardLabel" }, label), react.createElement("div", { className: "dsv-ov__cardValue" }, value));
		}
		/**
		* How many submissions one Session is holding.
		*
		* The current builds publish the list as `pendingSubmissions`; the `queue` field
		* this overview was written against is gone, and reading `.length` off it threw
		* while the overview rendered. Taking whichever field is really an array keeps
		* both builds working and reports "nothing waiting" instead of crashing when
		* neither is present.
		* @param session - the seat's Session snapshot.
		* @returns the number of waiting submissions.
		*/
		function waitingCount(session) {
			if (Array.isArray(session.pendingSubmissions)) return session.pendingSubmissions.length;
			if (Array.isArray(session.queue)) return session.queue.length;
			return 0;
		}
		/**
		* Read everything the overview shows from the seat's props.
		* @param props - composed slot props.
		* @returns the projected title and stats plus the live Session figures.
		*/
		function useOverview(props) {
			return {
				title: props.useProjection("title"),
				stats: props.useProjection("sessionStats"),
				running: props.useSession((s) => s.running),
				queueLength: props.useSession((s) => waitingCount(s)),
				hasMore: props.useSession((s) => s.hasMore)
			};
		}
		/**
		* The overview's title block.
		* @param data - values from {@link useOverview}.
		* @param subtitle - the seat-specific line under the title.
		* @returns the header element.
		*/
		function overviewHead(data, subtitle) {
			return react.createElement("div", null, react.createElement("div", { className: "dsv-ov__head" }, data.title || "未命名会话"), react.createElement("div", { className: "dsv-ov__sub" }, subtitle));
		}
		/**
		* The overview's figure grid.
		* @param data - values from {@link useOverview}.
		* @returns the grid element.
		*/
		function overviewGrid(data) {
			const stats = data.stats;
			return react.createElement("div", { className: "dsv-ov__grid" }, [
				card("turns", "轮次", stats ? formatCount(stats.turns) : "—"),
				card("steps", "步骤", stats ? formatCount(stats.steps) : "—"),
				card("llm", "模型耗时", stats ? formatMs(stats.llmMs) : "—"),
				card("tool", "工具耗时", stats ? formatMs(stats.toolMs) : "—"),
				card("tokens", "输出 token", stats ? formatCount(stats.decodeTokens) : "—"),
				card("state", "状态", data.running ? "运行中" : "空闲")
			]);
		}
		/**
		* The overview's footer: which Session this is and how much history is loaded.
		* @param data - values from {@link useOverview}.
		* @param sessionId - the Session being drawn.
		* @returns the footer element.
		*/
		function overviewFoot(data, sessionId) {
			return react.createElement("div", { className: "dsv-ov__foot" }, "会话 " + String(sessionId) + " · 排队 " + String(data.queueLength) + (data.hasMore ? " · 仍有更早历史未载入" : " · 历史已全部载入"));
		}
		/**
		* One row of the shortcut list behind the keyboard glyph.
		* @param key - the shortcut's key column.
		* @param text - what the shortcut does.
		* @returns the row element.
		*/
		function helpRow(key, text) {
			return react.createElement("div", {
				className: "dsm__helpRow",
				key
			}, react.createElement("span", { className: "dsm__helpKey" }, key), react.createElement("span", { className: "dsm__helpText" }, text));
		}
		/**
		* One option of a two-option toolbar switch.
		* @param label - the option's caption.
		* @param active - whether this option is the one in force.
		* @param title - the tooltip that spells the option out.
		* @param onClick - selects this option.
		* @returns the option button.
		*/
		function segmentOption(label, active, title, onClick) {
			return react.createElement("button", {
				key: label,
				type: "button",
				className: "dsm__segBtn",
				"data-active": active ? "true" : "false",
				"aria-pressed": active ? "true" : "false",
				title,
				onClick
			}, label);
		}
		/**
		* Open one right-sidebar tab type.
		* @param runtime - the plugin's live service accessors.
		* @param kind - the tab kind to open.
		*/
		function openInRightbar(runtime, kind) {
			runtime.sidebarRight().openTab(kind);
		}
		/**
		* Whether the right column is drawing the map right now.
		*
		* Asked before a jump, where it is the user's intent for this navigation; after
		* the switch the same question is about the target Session's own layout. A
		* collapsed column still names the map as its active layout tab, so collapse
		* alone means "not drawing".
		* @param runtime - the plugin's live service accessors.
		* @returns true while the map is on screen in the expanded column.
		*/
		function sidebarShowsMap(runtime) {
			try {
				const sidebarRight = runtime.sidebarRight();
				return sidebarRight.isExpanded?.() !== false && sidebarRight.active()?.kind === "session-map";
			} catch {
				return false;
			}
		}
		/**
		* Re-open the map in the Session a jump just switched to.
		*
		* The controller acts on whichever Session surface is bound, and the switch
		* rebinds it asynchronously, so opening immediately would land in the Session
		* being left. While that one is still bound its column is drawing the map, so
		* waiting for the map to disappear is what proves the target's own layout — the
		* per-Session seed — is in place. A target that already has the map open never
		* satisfies that test and is left as it is.
		* @param runtime - the plugin's live service accessors.
		*/
		function followMapIntoNextSession(runtime) {
			let attempts = 0;
			const tick = () => {
				attempts += 1;
				try {
					const sidebarRight = runtime.sidebarRight();
					if (sidebarRight.active()?.kind !== "session-map") {
						sidebarRight.openTab(MAP_KIND);
						return;
					}
				} catch {}
				if (attempts < 20) window.requestAnimationFrame(tick);
			};
			window.requestAnimationFrame(tick);
		}
		/**
		* The right column's own copy of the overview: same figures, panel spacing, and
		* no way to open a second copy of what is already on screen.
		* @param props - composed slot props.
		* @returns the panel body.
		*/
		function SidebarOverviewBody(props) {
			const data = useOverview(props);
			const measured = useElementWidth(props.width);
			const compact = measured.width < 640;
			return react.createElement("div", {
				className: "dsv-ov dsv-ov--panel",
				ref: measured.ref,
				"data-compact": compact ? "true" : "false"
			}, overviewHead(data, "sidebar.right.pane.tab · 由动态 Cordis 插件注册"), overviewGrid(data), overviewFoot(data, props.sessionId));
		}
		/**
		* Build the Conversation tab's overview body.
		* @param runtime - the plugin's live service accessors.
		* @returns the registered body component.
		*/
		function createOverviewTab(runtime) {
			function OverviewTab(props) {
				const data = useOverview(props);
				const measured = useElementWidth(props.width);
				const compact = measured.width < 640;
				const [error, setError] = react.useState(null);
				const onClick = () => {
					try {
						openInRightbar(runtime, OVERVIEW_KIND);
						setError(null);
					} catch (cause) {
						setError(errorText$5(cause));
					}
				};
				return react.createElement("div", {
					className: "dsv-ov",
					ref: measured.ref,
					"data-compact": compact ? "true" : "false"
				}, overviewHead(data, "对话视图；同样的内容可在右侧栏作为独立标签页打开"), overviewGrid(data), react.createElement("div", { className: "dsv-ov__actions" }, react.createElement("button", {
					type: "button",
					className: "dsv-ov__button",
					onClick
				}, "在右侧栏打开"), error === null ? null : react.createElement("span", { className: "dsv-ov__error" }, error)), overviewFoot(data, props.sessionId));
			}
			return OverviewTab;
		}
		/**
		* Toggle the map page in the right column.
		*
		* `active()` still reports the layout's active tab while the column is
		* collapsed, so only an on-screen map is a close target. Closing a hidden map
		* used to look like a dead button and made the next click "open" it.
		* @param runtime - the plugin's live service accessors.
		* @returns whether this click closed or opened the map.
		* @throws when the right column is absent; callers show the reason.
		*/
		function toggleMapRightbar(runtime) {
			const sidebarRight = runtime.sidebarRight();
			const expanded = typeof sidebarRight.isExpanded === "function" ? sidebarRight.isExpanded() : true;
			const active = sidebarRight.active();
			if (expanded && active !== void 0 && active.kind === "session-map") {
				sidebarRight.close(active.id);
				return "closed";
			}
			sidebarRight.openTab(MAP_KIND);
			return "opened";
		}
		/**
		* Build the Session header's launcher button.
		*
		* The tab row cannot host a launcher: every conversation.view cell IS a View,
		* and the header's tab button calls selectView(id) unconditionally. A View also
		* cannot read the previously selected id (that lives in ui-conversation's
		* private store), so it cannot bounce back precisely. A header utility is a
		* real button and leaves the View selection alone. It toggles instead of only
		* opening: the active tab plus the column's expanded state say whether the map
		* is on screen, without any extra state.
		* @param runtime - the plugin's live service accessors.
		* @returns the registered header utility component.
		*/
		function createMapLauncher(runtime) {
			function MapLauncher() {
				const [error, setError] = react.useState(null);
				const onClick = () => {
					try {
						toggleMapRightbar(runtime);
						setError(null);
					} catch (cause) {
						const message = errorText$5(cause);
						console.error("会话图谱：切换右侧栏失败", message);
						setError(message);
					}
				};
				return react.createElement("span", { className: "dsm-launchWrap" }, react.createElement("button", {
					type: "button",
					className: "dsm-launch",
					title: "在右侧栏打开或关闭会话图谱",
					onClick
				}, "会话图谱"), error === null ? null : react.createElement("span", { className: "dsm__error" }, error));
			}
			return MapLauncher;
		}
		/**
		* Join one user message's text blocks into a single line. Images and other
		* non-text blocks contribute nothing; a text-less message stays an empty node.
		* @param content - the event message's content blocks, as wire data.
		* @returns the space-joined text.
		*/
		function messageText(content) {
			if (!Array.isArray(content)) return "";
			let text = "";
			for (const block of content) {
				if (typeof block !== "object" || block === null) continue;
				const record = block;
				if (record.type !== "text" || typeof record.text !== "string") continue;
				text += text === "" ? record.text : " " + record.text;
			}
			return text;
		}
		/**
		* Extract every human `user/message` from a loaded Session event window, in
		* order. System prompts, injected context, and assistant events never become
		* nodes.
		* @param entries - the retained Session's event-window entries.
		* @returns the human messages, bound for {@link buildGraph}.
		*/
		function userMessagesOf(entries) {
			const messages = [];
			for (const entry of entries) {
				if (entry.type !== "event") continue;
				const event = entry.event;
				if (event === void 0 || event.type !== "user/message") continue;
				const data = event.data;
				if (typeof data !== "object" || data === null) continue;
				const source = data.source;
				if (typeof source !== "object" || source === null) continue;
				if (source.kind !== "user") continue;
				messages.push({
					seq: event.seq,
					text: messageText(data.content)
				});
			}
			return messages;
		}
		/**
		* The current Session and its ancestor chain, nearest first. The client event
		* window is loaded only for Sessions the app has opened; this path is small and
		* is where the canvas most needs steering inputs (the current tree).
		* @param current - the foreground Session id, when one is known.
		* @param byId - listed Session summaries.
		* @returns the path, empty when no foreground Session is known.
		*/
		function ancestorSessionIds(current, byId) {
			if (current === void 0) return [];
			const ids = [];
			const seen = /* @__PURE__ */ new Set();
			let id = current;
			while (id !== void 0 && !seen.has(id)) {
				seen.add(id);
				ids.push(id);
				id = byId[id]?.parentId;
				if (id !== void 0 && byId[id] === void 0) id = void 0;
			}
			return ids;
		}
		/**
		* The Session tag's text: its display title, keeping a distinguishing head and
		* tail when it is long. The full title and the per-canvas ordinal stay in the
		* tooltip and the action menu.
		* @param title - the Session's display title.
		* @param ordinal - the per-canvas Session number.
		* @returns the label rendered in the tag.
		*/
		function sessionTagLabel(title, ordinal) {
			const text = title.trim();
			if (text === "") return "会话" + String(ordinal);
			if (text.length <= 14) return text;
			return text.slice(0, 7) + "…" + text.slice(-4);
		}
		/** Stable empty creation-time map: one identity keeps the graph memo from moving. */
		const EMPTY_CREATED_AT = {};
		/**
		* Read the Host's per-Session creation times once per page.
		*
		* A fork's source is older than the fork, so these times let the canvas orient
		* a family instead of choosing its longest chain as the trunk. The read is
		* optional: an old Host, a composition without the route, or a failed request
		* leaves the direction-free choice in place (see `./graph`).
		* @returns creation times by Session id, or an empty map while unavailable.
		*/
		function useSessionCreatedAt() {
			const [createdAt, setCreatedAt] = react.useState(EMPTY_CREATED_AT);
			react.useEffect(() => {
				let cancelled = false;
				loadSessionCreatedAt().then((next) => {
					if (!cancelled && Object.keys(next).length > 0) setCreatedAt(next);
				});
				return () => {
					cancelled = true;
				};
			}, []);
			return createdAt;
		}
		/**
		* Read the plugin's observed fork edges, refreshed when the Session list moves.
		*
		* The ledger is exact where it has an edge and silent elsewhere; the graph keeps
		* inferring the rest. A list change can mean another page recorded an edge, so
		* the joined id list drives a re-read and local observations wake the view
		* immediately.
		* @param idsKey - joined listed Session ids, the list-change signal.
		* @returns parent id by child id.
		*/
		function useSessionForks(idsKey) {
			const [forkParents, setForkParents] = react.useState(currentForkParents);
			react.useEffect(() => subscribeSessionForks(() => setForkParents(currentForkParents())), []);
			react.useEffect(() => {
				refreshSessionForks();
			}, [idsKey]);
			return forkParents;
		}
		/**
		* Build one canvas body. One implementation, two seats; `showRightbarButton`
		* only hides the explicit "在右侧栏打开" control where the View already IS the
		* right column.
		* @param runtime - the plugin's live service accessors.
		* @param flags - the switches and per-run fold sets the plugin run owns.
		* @param showRightbarButton - whether to offer the "open in the right column" control.
		* @returns the registered canvas component.
		*/
		function createMapView(runtime, flags, showRightbarButton) {
			function SessionMapView(props) {
				const byId = props.useSessions((state) => state.byId);
				const ids = props.useSessions((state) => state.ids);
				const idsKey = ids.join("\0");
				const current = props.useSessions((state) => foregroundSessionId(state, props.sessionId));
				const projectionsBySession = props.useSessions((state) => state.projectionsBySession);
				const workspaces = props.useWorkspaces((state) => state.items);
				const createdAtById = useSessionCreatedAt();
				const forkParents = useSessionForks(idsKey);
				const [scope, setScope] = useFlag(flags.scope);
				const [direction, setDirection] = useFlag(flags.direction);
				const [foldRuns, setFoldRuns] = useFlag(flags.foldRuns);
				const [expandedRuns, setExpandedRuns] = useFlag(flags.expandedRuns);
				const [hideSubagents, setHideSubagents] = useFlag(flags.hideSubagents);
				const [view, setView] = react.useState({
					zoom: BASE_ZOOM,
					x: 28,
					y: 28
				});
				const [pan, setPan] = react.useState(null);
				const [placed, setPlaced] = react.useState(false);
				const [menuTargetId, setMenuTargetId] = react.useState(null);
				const [helpOpen, setHelpOpen] = react.useState(false);
				const [moreOpen, setMoreOpen] = react.useState(false);
				const [error, setError] = react.useState(null);
				const [turnMessages, setTurnMessages] = react.useState({});
				const [outlineRetry, setOutlineRetry] = react.useState(0);
				const panelRef = react.useRef(null);
				const measured = useElementWidth(props.width);
				const compact = mapToolbarMode(measured.width) === "compact";
				const coarse = useCoarsePointer();
				const pointers = react.useRef(/* @__PURE__ */ new Map());
				const pinch = react.useRef(null);
				const moved = react.useRef(0);
				const suppressClick = react.useRef(false);
				const lastTap = react.useRef(null);
				const pinchHandled = react.useRef(false);
				const outlineRequested = react.useRef(/* @__PURE__ */ new Set());
				const outlineForceRetry = react.useRef(false);
				const messagePath = react.useMemo(() => ancestorSessionIds(current ?? props.sessionId, byId), [
					current,
					props.sessionId,
					byId
				]);
				const messagePathKey = messagePath.join("\0");
				react.useEffect(() => {
					const sessions = runtime.sessions?.();
					if (sessions === void 0 || messagePath.length === 0) {
						setTurnMessages({});
						return;
					}
					const references = [];
					const unsubscribes = [];
					const loaded = {};
					let signature = "";
					const publish = () => {
						const next = { ...loaded };
						const nextSignature = messagePath.map((id) => id + ":" + (next[id] ?? []).map((message) => String(message.seq) + ":" + message.text).join("")).join("");
						if (nextSignature === signature) return;
						signature = nextSignature;
						setTurnMessages(next);
					};
					for (const id of messagePath) {
						let reference;
						try {
							reference = sessions.retain(id, { source: "dsh-session-map" });
						} catch {
							continue;
						}
						references.push(reference);
						const source = reference.binding.eventSource;
						let revision;
						let messages = [];
						const read = () => {
							try {
								const snapshot = source.getSnapshot();
								const change = snapshot.change;
								if (snapshot.revision !== void 0 && snapshot.revision === revision) return;
								revision = snapshot.revision;
								if (change?.kind === "append" && change.entries !== void 0) messages = [...messages, ...userMessagesOf(change.entries)];
								else if (change?.kind === "prepend" && change.entries !== void 0) messages = [...userMessagesOf(change.entries), ...messages];
								else if (change?.kind === "settle-assistant") {} else messages = userMessagesOf(snapshot.entries);
								loaded[id] = messages;
							} catch {
								loaded[id] = [];
							}
							publish();
						};
						read();
						unsubscribes.push(source.subscribe(read));
					}
					publish();
					return () => {
						for (const unsubscribe of unsubscribes) unsubscribe();
						for (const reference of references) reference.release();
					};
				}, [messagePathKey, runtime]);
				const scopeSessionId = scope === "current" ? current : void 0;
				const graph = react.useMemo(() => buildGraph(ids, byId, workspaces, hideSubagents, foldRuns, expandedRuns, scopeSessionId, direction, turnMessages, createdAtById, forkParents), [
					ids,
					byId,
					workspaces,
					hideSubagents,
					foldRuns,
					expandedRuns,
					scopeSessionId,
					direction,
					turnMessages,
					createdAtById,
					forkParents
				]);
				const refreshOutlines = react.useMemo(() => {
					const sessions = runtime.sessions?.();
					if (sessions === void 0 || typeof sessions.refreshProjections !== "function") return void 0;
					return sessions.refreshProjections.bind(sessions);
				}, [runtime]);
				const canRefreshOutlines = refreshOutlines !== void 0;
				const scanIds = lineageScanSessionIds(scope, current ?? props.sessionId, ids, byId, workspaces, hideSubagents);
				const scanKey = scanIds.join("\0");
				const scanSessions = react.useMemo(() => scanIds.map((id) => ({
					id,
					outlineMissing: !hasRowOutline(byId[id])
				})), [scanKey, byId]);
				react.useEffect(() => {
					if (refreshOutlines === void 0) return void 0;
					rearmDiscardedOutlines(outlineRequested.current, projectionsBySession);
					const retry = outlineForceRetry.current;
					outlineForceRetry.current = false;
					const queue = [...outlineRefreshQueue(scanSessions, projectionsBySession, outlineRequested.current, retry)];
					if (queue.length === 0) return void 0;
					let cancelled = false;
					let cursor = 0;
					const started = /* @__PURE__ */ new Set();
					const worker = async () => {
						while (!cancelled) {
							const id = queue[cursor];
							if (id === void 0) return;
							cursor += 1;
							outlineRequested.current.add(id);
							started.add(id);
							try {
								await refreshOutlines(id);
							} catch {}
						}
					};
					const width = Math.min(OUTLINE_READ_CONCURRENCY, queue.length);
					Promise.all(Array.from({ length: width }, () => worker()));
					return () => {
						cancelled = true;
						for (const id of queue) if (!started.has(id)) outlineRequested.current.delete(id);
					};
				}, [
					scanKey,
					scanSessions,
					projectionsBySession,
					refreshOutlines,
					outlineRetry
				]);
				const currentSession = current === void 0 ? void 0 : graph.sessionsById[current];
				const currentPath = react.useMemo(() => new Set(currentSession?.inheritedNodeIds ?? []), [currentSession]);
				const panelSize = () => {
					const element = panelRef.current;
					if (element === null) return {
						width: 900,
						height: 520
					};
					return {
						width: element.clientWidth,
						height: element.clientHeight
					};
				};
				const fit = () => {
					const size = panelSize();
					const scale = clampNumber(Math.min((size.width - 56) / Math.max(graph.width, 1), (size.height - 56) / Math.max(graph.height, 1)), MIN_ZOOM, BASE_ZOOM);
					setView({
						zoom: scale,
						x: (size.width - graph.width * scale) / 2,
						y: (size.height - graph.height * scale) / 2
					});
				};
				const centerOn = (node, zoom) => {
					const size = panelSize();
					setView({
						zoom,
						x: size.width / 2 - (node.x + 100) * zoom,
						y: size.height / 2 - (node.y + 23) * zoom
					});
				};
				const focusCurrent = () => {
					const session = current === void 0 ? void 0 : graph.sessionsById[current];
					const node = session === void 0 ? void 0 : graph.nodes.find((candidate) => candidate.id === session.headNodeId);
					if (node === void 0) {
						fit();
						return;
					}
					centerOn(node, BASE_ZOOM);
				};
				react.useLayoutEffect(() => {
					setPlaced(false);
				}, [
					foldRuns,
					hideSubagents,
					scope,
					direction
				]);
				react.useLayoutEffect(() => {
					if (placed || graph.nodes.length === 0) return;
					setPlaced(true);
					const size = panelSize();
					if (Math.min((size.width - 56) / Math.max(graph.width, 1), (size.height - 56) / Math.max(graph.height, 1)) >= 1.4) fit();
					else focusCurrent();
				});
				react.useEffect(() => {
					const element = panelRef.current;
					if (element === null) return void 0;
					const onWheel = (event) => {
						const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientHeight : 1;
						event.preventDefault();
						if (event.ctrlKey || event.metaKey) {
							const rect = element.getBoundingClientRect();
							const pointerX = event.clientX - rect.left;
							const pointerY = event.clientY - rect.top;
							const delta = -event.deltaY * unit;
							const factor = clampNumber(Math.pow(WHEEL_ZOOM_BASE, Math.sign(delta) * Math.max(Math.abs(delta), 1)), 1 / WHEEL_ZOOM_MAX_STEP, WHEEL_ZOOM_MAX_STEP);
							setView((previous) => {
								const zoom = clampNumber(previous.zoom * factor, MIN_ZOOM, MAX_ZOOM);
								if (zoom === previous.zoom) return previous;
								const ratio = zoom / previous.zoom;
								return {
									zoom,
									x: pointerX - (pointerX - previous.x) * ratio,
									y: pointerY - (pointerY - previous.y) * ratio
								};
							});
							return;
						}
						const sideways = event.shiftKey;
						const across = (sideways && event.deltaX === 0 ? event.deltaY : event.deltaX) * unit;
						const down = (sideways ? 0 : event.deltaY) * unit;
						if (across === 0 && down === 0) return;
						setView((previous) => ({
							zoom: previous.zoom,
							x: previous.x - across,
							y: previous.y - down
						}));
					};
					element.addEventListener("wheel", onWheel, { passive: false });
					return () => {
						element.removeEventListener("wheel", onWheel);
					};
				}, []);
				const zoomBy = (factor) => {
					setView((previous) => {
						const zoom = clampNumber(previous.zoom * factor, MIN_ZOOM, MAX_ZOOM);
						if (zoom === previous.zoom) return previous;
						const size = panelSize();
						const ratio = zoom / previous.zoom;
						return {
							zoom,
							x: size.width / 2 - (size.width / 2 - previous.x) * ratio,
							y: size.height / 2 - (size.height / 2 - previous.y) * ratio
						};
					});
				};
				const openRun = (runKey) => {
					setExpandedRuns(withMember(expandedRuns, runKey, true));
				};
				const toggleFoldRuns = () => {
					setFoldRuns(!foldRuns);
					setExpandedRuns(/* @__PURE__ */ new Set());
				};
				const pinchPoints = () => {
					const entries = [...pointers.current.values()];
					const first = entries[0];
					const second = entries[1];
					if (first === void 0 || second === void 0) return null;
					const a = {
						x: first.panelX,
						y: first.panelY
					};
					const b = {
						x: second.panelX,
						y: second.panelY
					};
					return {
						distance: pointerDistance(a, b),
						center: pointerCenter(a, b)
					};
				};
				const onPointerDown = (event) => {
					const target = event.target;
					const onHit = target instanceof Element && target.closest("[data-dsm-hit]") !== null;
					if (menuTargetId !== null) setMenuTargetId(null);
					if (helpOpen) setHelpOpen(false);
					if (moreOpen) setMoreOpen(false);
					suppressClick.current = false;
					const element = event.currentTarget;
					const rect = element.getBoundingClientRect();
					pointers.current.set(event.pointerId, {
						clientX: event.clientX,
						clientY: event.clientY,
						panelX: event.clientX - rect.left,
						panelY: event.clientY - rect.top
					});
					if (typeof element.setPointerCapture === "function") try {
						element.setPointerCapture(event.pointerId);
					} catch {}
					if (pointers.current.size >= 2) {
						const points = pinchPoints();
						pinchHandled.current = true;
						setPan(null);
						if (points !== null) pinch.current = {
							distance: points.distance,
							center: points.center,
							view
						};
						event.preventDefault();
						return;
					}
					if (onHit) return;
					event.preventDefault();
					moved.current = 0;
					setPan({
						pointerId: event.pointerId,
						pointerX: event.clientX,
						pointerY: event.clientY,
						x: view.x,
						y: view.y
					});
				};
				const onPointerMove = (event) => {
					if (pointers.current.get(event.pointerId) === void 0) return;
					const rect = event.currentTarget.getBoundingClientRect();
					pointers.current.set(event.pointerId, {
						clientX: event.clientX,
						clientY: event.clientY,
						panelX: event.clientX - rect.left,
						panelY: event.clientY - rect.top
					});
					if (pan !== null && event.pointerId === pan.pointerId) {
						moved.current = Math.max(moved.current, Math.hypot(event.clientX - pan.pointerX, event.clientY - pan.pointerY));
						const start = pan;
						setView((previous) => ({
							zoom: previous.zoom,
							x: start.x + (event.clientX - start.pointerX),
							y: start.y + (event.clientY - start.pointerY)
						}));
						return;
					}
					const start = pinch.current;
					if (start === null) return;
					const points = pinchPoints();
					if (points === null) return;
					setView(pinchView(start, points.center, points.distance));
				};
				const onPointerEnd = (event) => {
					if (!pointers.current.delete(event.pointerId)) return;
					if (pointers.current.size < 2) pinch.current = null;
					const element = event.currentTarget;
					if (pointers.current.size === 0) {
						if (typeof element.releasePointerCapture === "function") try {
							element.releasePointerCapture(event.pointerId);
						} catch {}
						if (pinchHandled.current) {
							suppressClick.current = true;
							pinchHandled.current = false;
						} else if (moved.current > 6) suppressClick.current = true;
						else if (pan !== null) {
							const rect = element.getBoundingClientRect();
							const point = {
								x: event.clientX - rect.left,
								y: event.clientY - rect.top
							};
							const now = Date.now();
							if (isDoubleTap(lastTap.current, now, point)) {
								lastTap.current = null;
								setView((current) => doubleTapView(current, point));
							} else lastTap.current = {
								time: now,
								point
							};
						}
						moved.current = 0;
						setPan(null);
						return;
					}
					const remaining = [...pointers.current.entries()][0];
					if (remaining === void 0) return;
					const [id, tracked] = remaining;
					moved.current = 0;
					setPan({
						pointerId: id,
						pointerX: tracked.clientX,
						pointerY: tracked.clientY,
						x: view.x,
						y: view.y
					});
				};
				const onPointerCancel = () => {
					pointers.current.clear();
					pinch.current = null;
					pinchHandled.current = false;
					moved.current = 0;
					suppressClick.current = true;
					setPan(null);
				};
				const openHere = () => {
					try {
						openInRightbar(runtime, MAP_KIND);
						setError(null);
					} catch (cause) {
						setError(errorText$5(cause));
					}
				};
				const menuNode = menuTargetId === null ? void 0 : graph.nodes.find((candidate) => candidate.id === menuTargetId);
				const menuSession = menuNode === void 0 ? void 0 : graph.sessionsById[menuNode.sessionId];
				let menu = null;
				if (menuNode !== void 0 && menuSession !== void 0) {
					const panel = panelSize();
					const zoom = view.zoom;
					let left = view.x + (menuNode.x + 200) * zoom + 10;
					if (left + 184 > panel.width - 8) left = view.x + menuNode.x * zoom - 184 - 10;
					let top = view.y + menuNode.y * zoom;
					if (top + 160 > panel.height - 8) top = panel.height - 160 - 8;
					if (left < 8) left = 8;
					if (top < 8) top = 8;
					const title = menuNode.kind === "turn" ? (menuNode.turn === null ? "" : "#" + String(menuNode.turn) + " ") + (menuNode.prompt === "" ? "(无提示预览)" : menuNode.prompt) : menuSession.title;
					const note = menuNode.kind === "turn" ? current !== void 0 && menuNode.sessionId !== current ? "该轮属于「" + sessionTagLabel(menuSession.title, menuSession.ordinal) + "」（继承轮次）；暂不能定位到具体轮次。" : "暂不能定位到具体轮次。" : menuSession.outlineMissing ? "该会话的轮次投影还没加载。" : menuSession.ownCount === 0 ? "该会话还没有自己的用户输入，只是一个分叉头。" : null;
					const items = [react.createElement("button", {
						key: "jump",
						type: "button",
						className: "dsm__menuItem",
						onClick: () => {
							setMenuTargetId(null);
							const follows = sidebarShowsMap(runtime);
							runtime.openSession(menuSession.id);
							if (follows) followMapIntoNextSession(runtime);
						}
					}, "跳转到该会话")];
					items.push(react.createElement("button", {
						key: "center",
						type: "button",
						className: "dsm__menuItem",
						onClick: () => {
							setMenuTargetId(null);
							centerOn(menuNode, view.zoom);
						}
					}, "在画布中居中"));
					items.push(react.createElement("button", {
						key: "cancel",
						type: "button",
						className: "dsm__menuItem",
						onClick: () => {
							setMenuTargetId(null);
						}
					}, "取消"));
					if (note !== null) items.push(react.createElement("div", {
						key: "note",
						className: "dsm__menuNote"
					}, note));
					menu = react.createElement("div", {
						className: "dsm__menu",
						style: {
							left: left + "px",
							top: top + "px",
							width: "184px"
						},
						onPointerDown: (event) => {
							event.stopPropagation();
						}
					}, react.createElement("div", {
						className: "dsm__menuTitle",
						title
					}, title), items);
				}
				const helpRows = coarse ? [
					helpRow("单指拖动", "平移画布"),
					helpRow("双指捏合", "缩放"),
					helpRow("双击空白处", "放大；再双击回到 100%"),
					helpRow("点按轮次节点", "打开该轮操作菜单"),
					helpRow("点按会话标签 / 会话头", "打开该会话操作菜单"),
					helpRow("点按 +N 条输入", "展开折叠的直链")
				] : [
					helpRow("滚轮", "上下平移画布"),
					helpRow("Shift + 滚轮", "左右平移画布"),
					helpRow("Ctrl / ⌘ + 滚轮", "缩放"),
					helpRow("拖动空白处", "平移画布"),
					helpRow("双击空白处", "放大；再双击回到 100%"),
					helpRow("点击轮次节点", "打开该轮操作菜单"),
					helpRow("点击会话标签 / 会话头", "打开该会话操作菜单"),
					helpRow("点击 +N 条输入", "展开折叠的直链")
				];
				const help = react.createElement("span", { className: "dsm__help" }, react.createElement("button", {
					type: "button",
					className: "dsm__btn dsm__helpBtn",
					"data-open": helpOpen ? "true" : "false",
					title: "操作提示",
					"aria-label": "操作提示",
					"aria-expanded": helpOpen ? "true" : "false",
					onClick: () => {
						setHelpOpen(!helpOpen);
					}
				}, KEYBOARD_GLYPH), helpOpen ? react.createElement("div", { className: "dsm__helpPanel" }, ...helpRows) : null);
				const scopeFallback = scope === "current" && graph.nodes.length > 0 && graph.scopeSessionId === void 0;
				const scanStates = scanSessions.map((session) => outlineReadStateOf(session.outlineMissing, projectionsBySession?.[session.id], canRefreshOutlines));
				const loadingOutlineCount = scanStates.filter((state) => state === "loading").length;
				const failedOutlineCount = scanStates.filter((state) => state === "failed").length;
				const missingOutlineCount = graph.sessions.filter((session) => session.outlineMissing).length;
				const retryOutlines = () => {
					outlineRequested.current.clear();
					outlineForceRetry.current = true;
					setOutlineRetry(outlineRetry + 1);
				};
				const outlineNotice = failedOutlineCount > 0 ? react.createElement("span", { className: "dsm__error" }, String(failedOutlineCount) + " 个会话的轮次投影读取失败", canRefreshOutlines ? react.createElement("button", {
					type: "button",
					className: "dsm__retry",
					title: "重新读取失败的轮次投影",
					onClick: retryOutlines
				}, "重试") : null) : loadingOutlineCount > 0 ? react.createElement("span", { className: "dsm__note" }, "正在读取 " + String(loadingOutlineCount) + " 个会话的轮次投影…") : missingOutlineCount > 0 ? react.createElement("span", { className: missingOutlineCount === graph.sessionCount ? "dsm__error" : "dsm__note" }, missingOutlineCount === graph.sessionCount ? "列表里没有 turnOutline 投影，只能显示会话头" : String(missingOutlineCount) + " 个会话没有轮次投影，只显示会话头") : null;
				const zoomPercent = String(Math.round(view.zoom / BASE_ZOOM * 100)) + "%";
				const titleNode = react.createElement("span", { className: "dsm__title" }, "会话图谱");
				const metaNode = react.createElement("span", { className: "dsm__meta" }, String(graph.sessionCount) + " 个会话 · " + String(graph.turnCount) + " 个轮次 · " + String(graph.treeCount) + " 棵树 · " + zoomPercent);
				const scopeSeg = react.createElement("span", {
					className: "dsm__seg",
					role: "group",
					"aria-label": "画布范围"
				}, segmentOption("当前会话树", scope === "current", "只画当前会话所在的那棵会话树：父链、与它并列的分支，以及它们的后代", () => {
					setScope("current");
				}), segmentOption("全部会话", scope === "all", "铺开列表里的全部会话", () => {
					setScope("all");
				}));
				const directionSeg = react.createElement("span", {
					className: "dsm__seg",
					role: "group",
					"aria-label": "树的生长方向"
				}, segmentOption("竖向", direction === "vertical", "会话树自上而下：子轮次在父轮次下方，分叉在两侧展开", () => {
					setDirection("vertical");
				}), segmentOption("横向", direction === "horizontal", "会话树自左向右：子轮次在父轮次右侧", () => {
					setDirection("horizontal");
				}));
				const scopeFallbackNote = scopeFallback ? react.createElement("span", { className: "dsm__note" }, "当前会话不在列表里，已显示全部会话") : null;
				const foldToggle = react.createElement("label", {
					className: "dsm__toggle",
					title: "直链超过 " + String(8) + " 条输入时折叠中间段；点击画布上的 +N 条输入可展开"
				}, react.createElement("input", {
					type: "checkbox",
					checked: foldRuns,
					onChange: toggleFoldRuns
				}), "折叠长直链");
				const subagentToggle = react.createElement("label", { className: "dsm__toggle" }, react.createElement("input", {
					type: "checkbox",
					checked: hideSubagents,
					onChange: (event) => {
						setHideSubagents(event.currentTarget.checked);
					}
				}), "隐藏子代理会话");
				const zoomOutButton = react.createElement("button", {
					type: "button",
					className: "dsm__btn",
					"aria-label": "缩小",
					title: "缩小",
					onClick: () => {
						zoomBy(1 / 1.25);
					}
				}, "−");
				const zoomInButton = react.createElement("button", {
					type: "button",
					className: "dsm__btn",
					"aria-label": "放大",
					title: "放大",
					onClick: () => {
						zoomBy(1.25);
					}
				}, "+");
				const focusButton = react.createElement("button", {
					type: "button",
					className: "dsm__btn",
					onClick: focusCurrent
				}, "定位当前");
				const fitButton = react.createElement("button", {
					type: "button",
					className: "dsm__btn",
					onClick: fit
				}, "适应窗口");
				const resetButton = react.createElement("button", {
					type: "button",
					className: "dsm__btn",
					title: "缩放回到 100%",
					onClick: () => {
						zoomBy(BASE_ZOOM / view.zoom);
					}
				}, "100%");
				const rightbarButton = showRightbarButton ? react.createElement("button", {
					type: "button",
					className: "dsm__btn",
					onClick: openHere
				}, "在右侧栏打开") : null;
				const errorNote = error === null ? null : react.createElement("span", { className: "dsm__error" }, error);
				const popoverButton = (key, label, onClick) => react.createElement("button", {
					key,
					type: "button",
					className: "dsm__popoverBtn",
					onClick: () => {
						onClick();
						setMoreOpen(false);
					}
				}, label);
				const compactBar = react.createElement("div", { className: "dsm__bar dsm__bar--compact" }, react.createElement("div", { className: "dsm__barRow" }, titleNode, metaNode, react.createElement("span", { className: "dsm__spacer" }), react.createElement("span", { className: "dsm__more" }, react.createElement("button", {
					type: "button",
					className: "dsm__btn dsm__moreBtn",
					"data-open": moreOpen ? "true" : "false",
					title: "更多操作",
					"aria-label": "更多操作",
					"aria-expanded": moreOpen ? "true" : "false",
					onClick: () => {
						setMoreOpen(!moreOpen);
						if (helpOpen) setHelpOpen(false);
					}
				}, "⋯"), moreOpen ? react.createElement("div", { className: "dsm__popover" }, popoverButton("direction-vertical", direction === "vertical" ? "方向：竖向 ✓" : "方向：竖向", () => {
					setDirection("vertical");
				}), popoverButton("direction-horizontal", direction === "horizontal" ? "方向：横向 ✓" : "方向：横向", () => {
					setDirection("horizontal");
				}), popoverButton("fold-runs", foldRuns ? "折叠长直链 ✓" : "折叠长直链", toggleFoldRuns), popoverButton("hide-subagents", hideSubagents ? "隐藏子代理会话 ✓" : "隐藏子代理会话", () => {
					setHideSubagents(!hideSubagents);
				}), popoverButton("focus", "定位当前", focusCurrent), popoverButton("fit", "适应窗口", fit), popoverButton("reset-zoom", "缩放回到 100%", () => {
					zoomBy(BASE_ZOOM / view.zoom);
				}), showRightbarButton ? popoverButton("rightbar", "在右侧栏打开", openHere) : null, scopeFallbackNote === null ? null : react.createElement("div", { className: "dsm__popoverNote" }, "当前会话不在列表里，已显示全部会话"), react.createElement("div", { className: "dsm__popoverSep" }), ...helpRows) : null)), react.createElement("div", { className: "dsm__barRow" }, scopeSeg, react.createElement("span", { className: "dsm__zoom" }, zoomOutButton, react.createElement("button", {
					type: "button",
					className: "dsm__btn dsm__zoomValue",
					title: "缩放回到 100%",
					onClick: () => {
						zoomBy(BASE_ZOOM / view.zoom);
					}
				}, zoomPercent), zoomInButton)), outlineNotice, errorNote);
				const bar = compact ? compactBar : react.createElement("div", { className: "dsm__bar" }, titleNode, metaNode, react.createElement("span", { className: "dsm__spacer" }), rightbarButton, scopeSeg, directionSeg, scopeFallbackNote, foldToggle, subagentToggle, zoomOutButton, zoomInButton, focusButton, fitButton, resetButton, help, outlineNotice, errorNote);
				const stage = graph.nodes.length === 0 ? react.createElement("div", { className: "dsm__empty" }, scope === "current" && ids.length > 0 ? "当前会话所在的会话树里没有可显示的会话" : "还没有任何会话") : react.createElement("div", {
					className: "dsm__stage",
					style: {
						width: graph.width + "px",
						height: graph.height + "px",
						transform: "translate(" + view.x + "px, " + view.y + "px) scale(" + view.zoom + ")"
					}
				}, react.createElement("svg", {
					className: "dsm__svg",
					width: graph.width,
					height: graph.height
				}, graph.edges.map((edge) => react.createElement("path", {
					key: edge.key,
					d: edge.d,
					className: EDGE_CLASS[edge.kind]
				}))), graph.captions.map((caption) => react.createElement("div", {
					key: caption.key,
					className: "dsm__caption",
					style: {
						left: caption.x + "px",
						top: caption.y + "px"
					}
				}, caption.text)), graph.markers.map((marker) => react.createElement("button", {
					key: marker.id,
					type: "button",
					"data-dsm-hit": "run",
					"data-kind": "run",
					className: "dsm__marker",
					style: {
						left: marker.x + "px",
						top: marker.y + "px",
						width: "96px",
						height: "22px"
					},
					title: "展开这条直链中间的 " + String(marker.count) + " 条用户输入",
					onClick: () => {
						if (suppressClick.current) return;
						openRun(marker.runKey);
					}
				}, "+ " + String(marker.count) + " 条输入")), graph.nodes.map((node) => {
					const session = graph.sessionsById[node.sessionId];
					if (session === void 0) return null;
					const status = session.running ? "运行中" : session.completed ? "已完成" : "空闲";
					const state = session.running ? "running" : session.completed ? "completed" : "idle";
					const isCurrent = node.sessionId === current;
					const onCurrentPath = !isCurrent && currentPath.has(node.id);
					const hiddenNote = node.hiddenInherited > 0 ? "继承 " + String(node.hiddenInherited) + " 轮（父会话已隐藏）" : "";
					const title = (node.kind === "head" ? [
						session.title,
						"会话" + String(session.ordinal) + " · " + status + (session.subagent ? " · 子代理" : ""),
						session.outlineMissing ? "轮次投影未加载" : "尚无自己的用户输入",
						hiddenNote
					] : [
						(node.turn === null ? "" : "#" + String(node.turn) + " ") + (node.prompt === "" ? "(无提示预览)" : node.prompt),
						node.response,
						"会话" + String(session.ordinal) + " · " + session.title,
						status + (session.subagent ? " · 子代理" : ""),
						node.hiddenInherited > 0 ? hiddenNote : ""
					]).filter((line) => line !== "").join("\n");
					const prompt = node.kind === "head" ? session.outlineMissing ? "投影未加载" : hiddenNote !== "" ? hiddenNote : "尚无输入" : (node.turn === null ? "" : "#" + String(node.turn) + " ") + (node.prompt === "" ? "(无提示预览)" : node.prompt);
					return react.createElement("button", {
						key: node.id,
						type: "button",
						"data-dsm-hit": "node",
						"data-kind": node.kind,
						"data-head": node.isHead ? "true" : "false",
						"data-tone": String(session.tone),
						"data-current": isCurrent ? "true" : "false",
						"data-on-current-path": onCurrentPath ? "true" : "false",
						"data-subagent": session.subagent ? "true" : "false",
						"data-menu": node.id === menuTargetId ? "true" : "false",
						className: "dsm__node",
						style: {
							left: node.x + "px",
							top: node.y + "px",
							width: "200px",
							height: "46px"
						},
						title,
						onClick: () => {
							if (suppressClick.current) return;
							setMenuTargetId(node.id);
						}
					}, node.isHead ? react.createElement("span", { className: "dsm__tagRow" }, react.createElement("span", {
						className: "dsm__tag",
						title: "会话" + String(session.ordinal) + " · " + session.title
					}, react.createElement("span", {
						className: "dsm__dot",
						"data-state": state
					}), react.createElement("span", { className: "dsm__tagText" }, sessionTagLabel(session.title, session.ordinal))), node.kind === "turn" && hiddenNote !== "" ? react.createElement("span", { className: "dsm__tagNote" }, String(node.hiddenInherited) + " 隐藏") : null) : null, react.createElement("span", { className: "dsm__prompt" }, prompt), node.forkCount > 0 ? react.createElement("span", { className: "dsm__branch" }, String(node.forkCount) + " 分支") : null);
				}));
				return react.createElement("div", {
					className: "dsm",
					ref: measured.ref,
					"data-compact": compact ? "true" : "false"
				}, bar, react.createElement("div", {
					className: "dsm__panel",
					"data-dragging": pan === null ? "false" : "true",
					ref: panelRef,
					onPointerDown,
					onPointerMove,
					onPointerUp: onPointerEnd,
					onPointerCancel
				}, stage, menu));
			}
			return SessionMapView;
		}
		// src/session-map/index.ts
		/** Plugin name the Loader reports for this bundle's browser half. */
		const name = "@xiguazhiprince/dsh-session-map";
		/** Hard dependency: there is nothing to register into before the slot registry exists. */
		const inject = ["slots"];
		/**
		* Browser-local preference holding whether the map's Conversation tab entries
		* (the overview and the turn-tree canvas) are registered.
		*
		* Not row config: the browser half is created by the web boot with a bare
		* `{ name }` (`packages/client/web/src/boot-client.ts`), and a boot manifest
		* row carries only `id`, `inject`, and `immediately`, so nothing a profile
		* writes reaches this program.
		*
		* The Session skills tab is deliberately outside this preference: it is a small
		* read-only list, so it registers by default whenever the typed skill Remote is
		* mounted.
		*/
		const CONVERSATION_VIEWS_KEY = "dsh.session-map.conversationViews";
		/**
		* Whether the map's Conversation tabs are registered when this browser recorded
		* no preference. The header launcher and both right-column tab types register
		* either way, so the map stays usable from the right column alone.
		*/
		const DEFAULT_CONVERSATION_VIEWS = false;
		/**
		* Read this browser's map Conversation-tab preference.
		* @returns true when the map's overview and canvas tabs should be registered.
		*/
		function conversationViewsEnabled() {
			if (typeof localStorage === "undefined") return DEFAULT_CONVERSATION_VIEWS;
			try {
				const stored = localStorage.getItem(CONVERSATION_VIEWS_KEY);
				if (stored === "true") return true;
				if (stored === "false") return false;
			} catch {}
			return DEFAULT_CONVERSATION_VIEWS;
		}
		/**
		* Client plugin body: inject the stylesheet, build the three bodies over one set
		* of plugin-run switches, and register every seat and tab type.
		* @param ctx - browser root context carrying the slot registry.
		*/
		function apply(ctx) {
			const slots = lookup$1(ctx, "slots");
			if (slots === void 0) return;
			installGitWindowPanel(ctx);
			installGitRightbarPage(ctx);
			installBtw(ctx);
			installQuoteToChat(ctx);
			installModelProvider(ctx);
			installModelCards(ctx);
			installAgentPresetBar(ctx);
			installMermaid(ctx);
			ctx.effect(() => {
				const element = document.createElement("style");
				element.textContent = CSS$2;
				document.head.appendChild(element);
				return () => {
					element.remove();
				};
			}, "session-views: stylesheet");
			installMcpApprovalClient(ctx);
			installNotifications(ctx);
			installForkDefaultModelSettings(ctx);
			ctx.effect(() => {
				const element = document.createElement("style");
				element.textContent = MCP_SESSION_CSS;
				document.head.appendChild(element);
				return () => {
					element.remove();
				};
			}, "mcp-session: stylesheet");
			const flags = {
				scope: createFlag(DEFAULT_MAP_SCOPE),
				direction: createFlag(DEFAULT_MAP_DIRECTION),
				foldRuns: createFlag(true),
				expandedRuns: createFlag(/* @__PURE__ */ new Set()),
				hideSubagents: createFlag(true)
			};
			const runtime = {
				sidebarRight: () => {
					const service = lookup$1(ctx, "sidebarRight");
					if (service === void 0) throw new Error("右侧栏服务 sidebarRight 不可用");
					return service;
				},
				openSession: (sessionId) => {
					const uiWorkspace = lookup$1(ctx, "uiWorkspace");
					if (uiWorkspace !== void 0 && typeof uiWorkspace.openSession === "function") {
						uiWorkspace.openSession(sessionId);
						return;
					}
					const sessions = lookup$1(ctx, "sessions");
					if (sessions !== void 0 && typeof sessions.open === "function") sessions.open(sessionId);
				},
				sessions: () => lookup$1(ctx, "sessions")
			};
			const MapLauncher = createMapLauncher(runtime);
			const OverviewTab = createOverviewTab(runtime);
			const SessionMapTab = createMapView(runtime, flags, true);
			const SidebarMapBody = createMapView(runtime, flags, false);
			ctx.effect(() => slots.inject("conversation.session.header.utilities", () => slots.register({
				name: "conversation.session.header.utilities",
				id: "session-map-launcher",
				order: 40
			}, MapLauncher)), "session-map: header launcher");
			const GitWorkspaceSettings = createGitWorkspaceSettings(createGitWorkspaceRuntime(ctx));
			ctx.effect(() => slots.inject("settings.section", () => slots.register({
				name: "settings.section",
				id: "git-workspace",
				order: 60,
				label: "从 Git 克隆"
			}, GitWorkspaceSettings)), "git-workspace: settings section");
			const SkillCatalogSettings = createSkillCatalogSettings(createSkillCatalogRuntime(ctx));
			ctx.effect(() => slots.inject("settings.section", () => slots.register({
				name: "settings.section",
				id: "skills",
				order: 30,
				label: "技能"
			}, SkillCatalogSettings)), "skill-catalog: settings section");
			const UsageStatsSettings = createUsageStatsSettings(createUsageStatsRuntime(ctx));
			ctx.effect(() => slots.inject("settings.section", () => slots.register({
				name: "settings.section",
				id: "usage-stats",
				order: 40,
				label: "用量统计"
			}, UsageStatsSettings)), "usage-stats: settings section");
			ctx.inject([
				"slots",
				"remote",
				"remote:workspaceFiles"
			], (scope) => {
				const scopedSlots = lookup$1(scope, "slots");
				const remote = lookup$1(scope, "remote");
				if (scopedSlots === void 0 || remote === void 0) return;
				const GitBranchBadge = createGitBranchBadge(remote);
				scope.effect(() => scopedSlots.inject("conversation.input.left", () => scopedSlots.register({
					name: "conversation.input.left",
					id: "session-map-git-branch",
					order: 10
				}, GitBranchBadge)), "session-map: git branch badge");
			});
			if (conversationViewsEnabled()) {
				ctx.effect(() => slots.inject("conversation.view", () => slots.register({
					name: "conversation.view",
					id: "session-overview",
					order: 20,
					label: "概览"
				}, OverviewTab)), "session-overview: conversation view entry");
				ctx.effect(() => slots.inject("conversation.view", () => slots.register({
					name: "conversation.view",
					id: "session-map",
					order: 30,
					label: "会话图谱"
				}, SessionMapTab)), "session-map: conversation view entry");
			}
			ctx.inject([
				"slots",
				"remote",
				"remote:skills"
			], (scope) => {
				const scopedSlots = lookup$1(scope, "slots");
				if (scopedSlots === void 0) return;
				const SessionSkillsTab = createSessionSkillsTab(createSessionSkillRuntime(scope));
				scope.effect(() => scopedSlots.inject("conversation.view", () => scopedSlots.register({
					name: "conversation.view",
					id: "session-skills",
					order: 40,
					label: "技能"
				}, SessionSkillsTab)), "session-skills: conversation view entry");
			});
			const AgentInstructionsTab = createAgentInstructionsTab(createAgentInstructionsRuntime(ctx));
			ctx.effect(() => slots.inject("conversation.view", () => slots.register({
				name: "conversation.view",
				id: "session-instructions",
				order: 50,
				label: "指令"
			}, AgentInstructionsTab)), "session-instructions: conversation view entry");
			const mcpRuntime = createMcpManagerRuntime(ctx);
			const McpManagerTab = createMcpManagerTab(mcpRuntime);
			ctx.effect(() => slots.inject("conversation.view", () => slots.register({
				name: "conversation.view",
				id: "session-mcp",
				order: 60,
				label: "MCP"
			}, McpManagerTab)), "session-mcp: conversation view entry");
			const mcpSessionStore = createMcpSessionStore(mcpRuntime);
			const McpSessionChip = createMcpSessionChip(mcpRuntime, {
				manager: McpManagerTab,
				store: mcpSessionStore
			});
			ctx.effect(() => slots.inject("conversation.input.left", () => slots.register({
				name: "conversation.input.left",
				id: "session-map-mcp-session",
				order: 30
			}, McpSessionChip)), "mcp-session: composer chip");
			const McpPanelSection = createMcpSessionPanelSection(mcpSessionStore, { manager: McpManagerTab });
			const McpPanelCount = createMcpSessionPanelCount(mcpSessionStore);
			ctx.effect(() => slots.inject("conversation.session.panel.section", () => slots.register({
				name: "conversation.session.panel.section",
				id: "mcp-session",
				order: 20,
				label: "本会话的 MCP"
			}, McpPanelSection)), "mcp-session: session panel section");
			ctx.effect(() => slots.inject("conversation.session.panel.section.actions", () => slots.register({
				name: "conversation.session.panel.section.actions",
				key: "mcp-session"
			}, McpPanelCount)), "mcp-session: session panel count");
			const McpSessionAllowsStrip = createMcpSessionAllowsStrip(mcpRuntime);
			ctx.effect(() => slots.inject("conversation.input.dock", () => slots.register({
				name: "conversation.input.dock",
				id: "session-map-mcp-allows",
				order: 10
			}, McpSessionAllowsStrip)), "mcp-session-allows: composer dock");
			ctx.inject(["sessions"], (scope) => {
				installForkRecorder(scope);
			});
			ctx.inject(["slots", "sidebarRightTabs"], (scope) => {
				const scopedSlots = lookup$1(scope, "slots");
				const sidebarRightTabs = lookup$1(scope, "sidebarRightTabs");
				if (scopedSlots === void 0 || sidebarRightTabs === void 0) return;
				const claimType = createTypeClaimer(sidebarRightTabs);
				ctx.effect(claimType(OVERVIEW_TYPE_ID, OVERVIEW_KIND, () => "会话概览"), "session-overview: rightbar tab type");
				ctx.effect(() => scopedSlots.inject("sidebar.right.pane.tab", () => scopedSlots.register({
					name: "sidebar.right.pane.tab",
					key: OVERVIEW_TYPE_ID
				}, SidebarOverviewBody)), "session-overview: rightbar tab body");
				ctx.effect(claimType(MAP_TYPE_ID, MAP_KIND, () => "会话图谱", () => "会话图谱", () => "所有会话的轮次树画布"), "session-map: rightbar tab type");
				ctx.effect(() => scopedSlots.inject("sidebar.right.pane.tab", () => scopedSlots.register({
					name: "sidebar.right.pane.tab",
					key: MAP_TYPE_ID
				}, SidebarMapBody)), "session-map: rightbar tab body");
			});
		}
		exports.apply = apply;
		exports.inject = inject;
		exports.name = name;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map