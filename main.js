// Project Info — Auto-detect tech stack on project open
// Primary capability: Workspace Events

var statusId = "project.info";

function detectLanguage() {
  if (nexion.fs.exists("Package.swift") || nexion.fs.exists("*.xcodeproj")) return "Swift";
  if (nexion.fs.exists("Cargo.toml")) return "Rust";
  if (nexion.fs.exists("go.mod")) return "Go";
  if (nexion.fs.exists("tsconfig.json")) return "TypeScript";
  if (nexion.fs.exists("package.json")) return "JavaScript";
  if (nexion.fs.exists("pyproject.toml") || nexion.fs.exists("setup.py") || nexion.fs.exists("requirements.txt")) return "Python";
  if (nexion.fs.exists("Gemfile")) return "Ruby";
  if (nexion.fs.exists("composer.json")) return "PHP";
  if (nexion.fs.exists("pom.xml") || nexion.fs.exists("build.gradle")) return "Java";
  if (nexion.fs.exists("mix.exs")) return "Elixir";
  if (nexion.fs.exists("pubspec.yaml")) return "Dart";
  return null;
}

function detectPackageManager() {
  if (nexion.fs.exists("Package.swift")) return "SPM";
  if (nexion.fs.exists("Cargo.toml")) return "Cargo";
  if (nexion.fs.exists("go.mod")) return "Go Modules";
  if (nexion.fs.exists("bun.lockb")) return "Bun";
  if (nexion.fs.exists("yarn.lock")) return "Yarn";
  if (nexion.fs.exists("pnpm-lock.yaml")) return "pnpm";
  if (nexion.fs.exists("package-lock.json")) return "npm";
  if (nexion.fs.exists("package.json")) return "npm";
  if (nexion.fs.exists("Pipfile")) return "Pipenv";
  if (nexion.fs.exists("poetry.lock")) return "Poetry";
  if (nexion.fs.exists("requirements.txt")) return "pip";
  if (nexion.fs.exists("Gemfile")) return "Bundler";
  if (nexion.fs.exists("composer.json")) return "Composer";
  if (nexion.fs.exists("Podfile")) return "CocoaPods";
  return null;
}

function detectBuildSystem() {
  if (nexion.fs.exists("Makefile")) return "Make";
  if (nexion.fs.exists("CMakeLists.txt")) return "CMake";
  if (nexion.fs.exists("Dockerfile")) return "Docker";
  if (nexion.fs.exists("docker-compose.yml") || nexion.fs.exists("compose.yml")) return "Docker Compose";
  if (nexion.fs.exists("Justfile")) return "Just";
  if (nexion.fs.exists("Taskfile.yml")) return "Task";
  if (nexion.fs.exists("Rakefile")) return "Rake";
  if (nexion.fs.exists("webpack.config.js")) return "Webpack";
  if (nexion.fs.exists("vite.config.ts") || nexion.fs.exists("vite.config.js")) return "Vite";
  if (nexion.fs.exists("turbo.json")) return "Turborepo";
  return null;
}

function detectGitInfo() {
  var info = {};

  var branchResult = nexion.process.spawn("git", ["branch", "--show-current"]);
  if (branchResult.exitCode === 0) info.branch = branchResult.stdout.trim();

  var remoteResult = nexion.process.spawn("git", ["remote", "get-url", "origin"]);
  if (remoteResult.exitCode === 0) {
    var url = remoteResult.stdout.trim();
    // Extract user/repo from GitHub/GitLab URLs
    var match = url.match(/[:/]([^/]+\/[^/.]+)(?:\.git)?$/);
    if (match) info.repo = match[1];
    if (url.indexOf("github.com") !== -1) info.host = "GitHub";
    else if (url.indexOf("gitlab.com") !== -1) info.host = "GitLab";
    else if (url.indexOf("bitbucket.org") !== -1) info.host = "Bitbucket";
  }

  return info;
}

function detectFramework() {
  if (nexion.fs.exists("package.json")) {
    try {
      var pkg = JSON.parse(nexion.fs.readFile("package.json"));
      var deps = Object.keys(pkg.dependencies || {}).concat(Object.keys(pkg.devDependencies || {}));
      if (deps.indexOf("next") !== -1) return "Next.js";
      if (deps.indexOf("nuxt") !== -1) return "Nuxt";
      if (deps.indexOf("react") !== -1) return "React";
      if (deps.indexOf("vue") !== -1) return "Vue";
      if (deps.indexOf("svelte") !== -1) return "Svelte";
      if (deps.indexOf("express") !== -1) return "Express";
      if (deps.indexOf("fastify") !== -1) return "Fastify";
      if (deps.indexOf("hono") !== -1) return "Hono";
      if (deps.indexOf("electron") !== -1) return "Electron";
    } catch (e) {}
  }
  if (nexion.fs.exists("requirements.txt") || nexion.fs.exists("pyproject.toml")) {
    try {
      var content = nexion.fs.exists("requirements.txt") ? nexion.fs.readFile("requirements.txt") : nexion.fs.readFile("pyproject.toml");
      if (content.indexOf("django") !== -1) return "Django";
      if (content.indexOf("flask") !== -1) return "Flask";
      if (content.indexOf("fastapi") !== -1) return "FastAPI";
    } catch (e) {}
  }
  if (nexion.fs.exists("composer.json")) {
    try {
      var composer = JSON.parse(nexion.fs.readFile("composer.json"));
      var req = Object.keys(composer.require || {});
      if (req.indexOf("laravel/framework") !== -1) return "Laravel";
      if (req.indexOf("symfony/framework-bundle") !== -1) return "Symfony";
      if (req.indexOf("slim/slim") !== -1) return "Slim";
    } catch (e) {}
  }
  return null;
}

function buildSummary() {
  var parts = [];
  var lang = detectLanguage();
  var pm = detectPackageManager();
  var build = detectBuildSystem();
  var git = detectGitInfo();
  var framework = detectFramework();

  if (lang) parts.push(lang + (framework ? " (" + framework + ")" : ""));
  if (pm) parts.push(pm);
  if (build) parts.push(build);
  if (git.host && git.repo) parts.push(git.host + ": " + git.repo);
  if (git.branch) parts.push("Branch: " + git.branch);

  return {
    summary: parts.join(" · "),
    language: lang,
    packageManager: pm,
    buildSystem: build,
    framework: framework,
    git: git
  };
}

function showWelcome() {
  var info = buildSummary();

  if (!info.summary) {
    nexion.notifications.showInfo("Project opened. Could not auto-detect stack.");
    return;
  }

  nexion.ui.updateStatusItem(statusId, info.summary.length > 120 ? info.summary.substring(0, 117) + "..." : info.summary);

  var msg = parseElement(info);
  nexion.notifications.show({ message: msg, title: "Project Stack", level: "info", width: 500, height: 500 });
}

function activate() {
  nexion.ui.registerStatusItem({ id: statusId, text: "" });

  nexion.commands.register("project.detect", function () {
    var info = buildSummary();
    var msg = parseElement(info);

    nexion.notifications.show({ message: msg, title: "Project Stack", level: "info", width: 500, height: 500 });
  });

  nexion.workspace.onDidOpen(function () {
    showWelcome();
  });

  // Show on activate if project already open
  if (nexion.fs.cwd()) {
    var info = buildSummary();
    if (info.summary) {
      nexion.ui.updateStatusItem(statusId, info.summary.length > 120 ? info.summary.substring(0, 117) + "..." : info.summary);
    }
  }
}

function parseElement(info) {
    var msg = "- **Language:** " + (info.language || "Unknown") + "\n";
    if (info.framework) msg += "- **Framework:** " + info.framework + "\n";
    msg += "- **Package Manager:** " + (info.packageManager || "None") + "\n";
    if (info.buildSystem) msg += "- **Build System:** " + info.buildSystem + "\n";
    if (info.git.host) msg += "- **Host:** " + info.git.host + "\n";
    if (info.git.repo) msg += "- **Repo:** " + info.git.repo + "\n";
    if (info.git.branch) msg += "- **Branch:** " + info.git.branch + "\n";

    return msg;
}

function deactivate() {
  nexion.ui.removeStatusItem(statusId);
}
