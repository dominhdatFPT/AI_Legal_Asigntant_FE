'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const publicDir = path.join(__dirname, '..', 'public');
const bundlesDir = path.join(publicDir, 'bundles');
const manifestFile = path.join(bundlesDir, 'manifest.json');

// Plugin giải quyết import dạng "/foo.js" / "/bar.mjs" về AI_Legal/public/,
// giữ nguyên external cho các module đã đánh dấu hoặc CDN/vendor.
function createPublicResolvePlugin(externalSet) {
  return {
    name: 'ai-legal-public-resolve',
    setup(build) {
      build.onResolve({ filter: /^https?:\/\// }, (args) => ({ path: args.path, external: true }));
      build.onResolve({ filter: /^\/vendor\// }, (args) => ({ path: args.path, external: true }));
      build.onResolve({ filter: /^\// }, (args) => {
        if (externalSet.has(args.path)) {
          return { path: args.path, external: true };
        }
        const resolved = path.join(publicDir, args.path.slice(1));
        if (fs.existsSync(resolved)) {
          return { path: resolved };
        }
        return { path: args.path, external: true };
      });
    }
  };
}

// Danh sách bundle cho toàn bộ hệ thống (25 route):
// Mỗi entry tạo 1 file nén gắn content hash 10 ký tự (Cache-Control: public, max-age=31536000, immutable).
const BUNDLE_SPECS = [
  // 1. Shared singletons (map qua <script type="importmap"> để mọi inline/lazy script dùng chung 1 instance)
  {
    name: 'auth-core',
    contents: "export * from '/auth-api.js';",
    external: []
  },
  {
    name: 'support-core',
    contents: "export * from '/support-api.js';",
    external: ['/auth-api.js']
  },
  {
    name: 'admin-core',
    contents: "export * from '/admin-api.js';",
    external: ['/auth-api.js']
  },

  // 2. Self-contained 1-JS-request page bundles
  {
    name: 'page-admin-legal-documents',
    contents: "import '/notification-bell.js';\nimport '/admin-legal-documents.js';",
    external: []
  },
  {
    name: 'page-forgot-password',
    contents: "import '/forgot-password.js';",
    external: []
  },

  // 3. Classic IIFE bundles cho các trang công khai / đăng nhập / 404 (gộp 2–7 file defer thành 1 file)
  {
    name: 'page-welcome',
    format: 'iife',
    contents: "import '/drum-constellation.js';\nimport '/legal-markdown.js';",
    external: []
  },
  {
    name: 'page-not-found',
    format: 'iife',
    contents: "import '/faulty-terminal.js';\nimport '/fuzzy-text.js';\nimport '/glitch-text.js';",
    external: []
  },
  {
    name: 'auth-fx',
    format: 'iife',
    contents: [
      "import '/auth-showcase.js';",
      "import '/auth-motion.js';",
      "import '/drum-constellation.js';",
      "import '/auth-decor.js';",
      "import '/split-flap-text.js';",
      "import '/auth-deck.js';",
      "import '/gooey-nav.js';"
    ].join('\n'),
    external: []
  },
  {
    name: 'page-auth',
    contents: "import '/spring-check.js';\nimport '/signup-auth.js';",
    external: ['/auth-api.js']
  },

  // 4. All Admin page bundles (mỗi trang quản trị chỉ còn 1–2 file JS!)
  {
    name: 'page-admin-dashboard',
    contents: [
      "import '/notification-bell.js';",
      "import '/admin-reports-widget.js';",
      "import '/ai-chat-launcher.js';",
      "import '/admin-dashboard-data.js';"
    ].join('\n'),
    external: ['/auth-api.js', '/admin-ai-chat.js']
  },
  {
    name: 'page-admin-reports',
    contents: "import '/notification-bell.js';\nimport '/admin-reports.js';\nimport '/ai-chat-launcher.js';",
    external: ['/auth-api.js', '/admin-ai-chat.js']
  },
  {
    name: 'page-admin-broadcasts',
    contents: "import '/notification-bell.js';\nimport '/admin-broadcasts.js';\nimport '/ai-chat-launcher.js';",
    external: ['/auth-api.js', '/admin-ai-chat.js']
  },
  {
    name: 'page-admin-forms',
    contents: "import '/notification-bell.js';\nimport '/form-templates-admin.js';\nimport '/ai-chat-launcher.js';",
    external: ['/auth-api.js', '/admin-ai-chat.js']
  },
  {
    name: 'page-user-management',
    contents: [
      "import '/notification-bell.js';",
      "import '/ai-chat-launcher.js';",
      "export * from '/admin-users.js';",
      "export * from '/admin-lawyer-review.js';"
    ].join('\n'),
    external: ['/auth-api.js', '/admin-ai-chat.js']
  },

  // 5. All User shells & page bundles (mỗi trang người dùng chỉ còn 2–3 file JS!)
  {
    name: 'user-shell',
    contents: "import '/user-header.js';\nimport '/pill-nav.js';\nimport '/ghost-fibers.js';\nimport '/line-waves.js';",
    external: ['/auth-api.js', '/notification-bell.js', '/report-ui.js']
  },
  {
    name: 'user-shell-chat',
    contents: [
      "import '/user-header.js';",
      "import '/pill-nav.js';",
      "import '/ghost-fibers.js';",
      "import '/line-waves.js';",
      "import '/ai-chat-launcher.js';",
      "import '/user-page-theme.js';"
    ].join('\n'),
    external: ['/auth-api.js', '/notification-bell.js', '/report-ui.js', '/admin-ai-chat.js']
  },
  {
    name: 'page-document-storages',
    contents: [
      "import '/user-header.js';",
      "import '/pill-nav.js';",
      "import '/ghost-fibers.js';",
      "import '/line-waves.js';",
      "import '/ai-chat-launcher.js';",
      "export * from '/contract-catalog.js';"
    ].join('\n'),
    external: ['/auth-api.js', '/notification-bell.js', '/report-ui.js', '/admin-ai-chat.js', '/motion-kit.js']
  },
  {
    name: 'page-document-viewer',
    contents: [
      "import '/user-header.js';",
      "import '/pill-nav.js';",
      "import '/ghost-fibers.js';",
      "import '/line-waves.js';",
      "import '/contract-viewer.js';"
    ].join('\n'),
    external: ['/auth-api.js', '/notification-bell.js', '/report-ui.js', '/motion-kit.js']
  },
  {
    name: 'page-form-library',
    contents: [
      "import '/user-header.js';",
      "import '/pill-nav.js';",
      "import '/ghost-fibers.js';",
      "import '/line-waves.js';",
      "import '/ai-chat-launcher.js';",
      "import '/form-library.js';"
    ].join('\n'),
    external: ['/auth-api.js', '/notification-bell.js', '/report-ui.js', '/admin-ai-chat.js']
  },
  {
    name: 'page-chatbox',
    contents: [
      "import '/user-header.js';",
      "import '/pill-nav.js';",
      "import '/ghost-fibers.js';",
      "import '/line-waves.js';",
      "import '/ai-chat-launcher.js';",
      "import '/user-page-theme.js';",
      "export * from '/chatbox.js';"
    ].join('\n'),
    external: ['/auth-api.js', '/notification-bell.js', '/admin-ai-chat.js']
  },
  {
    name: 'page-support',
    contents: [
      "import '/user-header.js';",
      "import '/pill-nav.js';",
      "import '/ghost-fibers.js';",
      "import '/line-waves.js';",
      "import '/ai-chat-launcher.js';",
      "import '/user-page-theme.js';",
      "import '/support-page.js';"
    ].join('\n'),
    external: ['/auth-api.js', '/notification-bell.js', '/admin-ai-chat.js']
  },
  {
    name: 'user-dashboard-bundle',
    contents: [
      "export * from '/user-dashboard-data.js';",
      "import '/user-dashboard-fx.js';",
      "import '/folder-float.js';"
    ].join('\n'),
    external: ['/auth-api.js', '/user-dashboard-navigation.js']
  },
  {
    name: 'location-bundle',
    contents: [
      "export * from '/location-search.js';",
      "import '/location-background.js';",
      "import '/location-fx.js';"
    ].join('\n'),
    external: ['/auth-api.js']
  },

  // 6. Lazy-loaded feature bundles (nạp đúng 1 file thay vì 3–7 file khi bấm nút / mở form)
  {
    name: 'admin-bell',
    contents: "import '/notification-bell.js';",
    external: ['/auth-api.js']
  },
  {
    name: 'report-ui',
    contents: "export * from '/report-ui.js';",
    external: ['/auth-api.js', '/support-api.js']
  },
  {
    name: 'admin-ai-chat',
    contents: "import '/admin-ai-chat.js';",
    external: ['/auth-api.js']
  },
  {
    name: 'submission-kit',
    contents: [
      "export * from '/field-rules.js';",
      "export * from '/form-template-service.js';",
      "export * from '/form-renderer.js';",
      "export * from '/form-blocks.js';",
      "export * from '/ai-field-check.js';",
      "export * from '/reference-catalog.mjs';",
      "export * from '/submission-recipient.mjs';"
    ].join('\n'),
    external: ['/auth-api.js']
  },
  {
    name: 'motion-kit',
    contents: "export * from '/motion-kit.js';",
    external: []
  }
];

async function buildBundles({ silent = false } = {}) {
  const esbuild = require('esbuild');
  fs.mkdirSync(bundlesDir, { recursive: true });

  const manifest = {
    generatedAt: new Date().toISOString(),
    bundles: {},
    importMap: {}
  };
  const keepFiles = new Set(['manifest.json']);

  const built = await Promise.all(BUNDLE_SPECS.map(async (spec) => {
    const externalSet = new Set(spec.external || []);
    const result = await esbuild.build({
      stdin: {
        contents: spec.contents,
        resolveDir: publicDir,
        sourcefile: `${spec.name}.entry.js`,
        loader: 'js'
      },
      bundle: true,
      format: spec.format || 'esm',
      target: ['es2022'],
      minify: true,
      write: false,
      legalComments: 'none',
      plugins: [createPublicResolvePlugin(externalSet)]
    });
    return { spec, out: result.outputFiles[0] };
  }));

  for (const { spec, out } of built) {
    const hash = crypto.createHash('sha256').update(out.contents).digest('hex').slice(0, 10);
    const fileName = `${spec.name}.${hash}.js`;
    const fullPath = path.join(bundlesDir, fileName);
    if (!fs.existsSync(fullPath)) {
      fs.writeFileSync(fullPath, out.contents);
    }
    keepFiles.add(fileName);
    manifest.bundles[spec.name] = `/bundles/${fileName}`;
    if (!silent) {
      console.log(`  ${fileName.padEnd(44)} ${(out.contents.length / 1024).toFixed(1).padStart(6)} KB`);
    }
  }

  manifest.importMap = {
    '/auth-api.js': manifest.bundles['auth-core'],
    '/support-api.js': manifest.bundles['support-core'],
    '/admin-api.js': manifest.bundles['admin-core'],
    '/notification-bell.js': manifest.bundles['admin-bell'],
    '/report-ui.js': manifest.bundles['report-ui'],
    '/admin-ai-chat.js': manifest.bundles['admin-ai-chat'],
    '/motion-kit.js': manifest.bundles['motion-kit'],
    '/user-dashboard-data.js': manifest.bundles['user-dashboard-bundle'],
    '/user-dashboard-fx.js': manifest.bundles['user-dashboard-bundle'],
    '/folder-float.js': manifest.bundles['user-dashboard-bundle'],
    '/location-search.js': manifest.bundles['location-bundle'],
    '/location-background.js': manifest.bundles['location-bundle'],
    '/location-fx.js': manifest.bundles['location-bundle'],
    '/field-rules.js': manifest.bundles['submission-kit'],
    '/form-template-service.js': manifest.bundles['submission-kit'],
    '/form-renderer.js': manifest.bundles['submission-kit'],
    '/form-blocks.js': manifest.bundles['submission-kit'],
    '/ai-field-check.js': manifest.bundles['submission-kit'],
    '/reference-catalog.mjs': manifest.bundles['submission-kit'],
    '/submission-recipient.mjs': manifest.bundles['submission-kit']
  };

  // Xóa các file bundle hash cũ để thư mục bundles/ luôn sạch sẽ
  for (const existing of fs.readdirSync(bundlesDir)) {
    if (!keepFiles.has(existing) && existing.endsWith('.js')) {
      try { fs.unlinkSync(path.join(bundlesDir, existing)); } catch {}
    }
  }

  fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  return manifest;
}

if (require.main === module) {
  console.log('Building FE immutable JS bundles...');
  buildBundles({ silent: false }).then(() => {
    console.log('Done.');
  }).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { buildBundles, bundlesDir, manifestFile, publicDir };
