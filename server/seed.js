const db = require('./database');
const bcrypt = require('bcryptjs');

async function seed() {
  console.log('🌱 Seeding database with rich task items...');

  // Ensure demo user exists
  let demoUser = db.prepare('SELECT * FROM users WHERE email = ?').get('demo@taskflow.dev');
  let userId;

  if (!demoUser) {
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash('demopass123', salt);
    const avatar_url = 'https://api.dicebear.com/7.x/bottts/svg?seed=DemoUser';

    const info = db.prepare(`
      INSERT INTO users (username, email, password_hash, avatar_url)
      VALUES (?, ?, ?, ?)
    `).run('DemoUser', 'demo@taskflow.dev', password_hash, avatar_url);

    userId = info.lastInsertRowid;
  } else {
    userId = demoUser.id;
  }

  // Clear existing tasks and activity logs
  db.prepare('DELETE FROM tasks WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM activity_logs').run();

  const sampleTasks = [
    // --- URGENT / HIGH PRIORITY ---
    {
      title: '🚨 Fix Critical Socket.io Reconnection Bug',
      description: 'Investigate edge cases where client WebSocket disconnects during network switching and fails to auto-reconnect.',
      priority: 'urgent',
      status: 'in_progress',
      category: 'Bugfix',
      due_date: '2026-07-31',
      subtasks: JSON.stringify([
        { id: 1, text: 'Reproduce disconnect event in network tab', completed: true },
        { id: 2, text: 'Implement exponential backoff retry in socket.js', completed: true },
        { id: 3, text: 'Add offline banner alert when disconnected', completed: false }
      ])
    },
    {
      title: '🔐 Implement OAuth 2.0 Google & GitHub Login',
      description: 'Expand authentication options to support one-click social login via Passport.js / OAuth2 standard.',
      priority: 'urgent',
      status: 'todo',
      category: 'Security',
      due_date: '2026-08-01',
      subtasks: JSON.stringify([
        { id: 1, text: 'Register OAuth application keys on Google Cloud Console', completed: false },
        { id: 2, text: 'Add Passport Google Strategy middleware', completed: false },
        { id: 3, text: 'Create social login UI buttons on AuthModal', completed: false }
      ])
    },
    {
      title: '🚀 Optimize SQLite Queries & WAL Journal Mode',
      description: 'Benchmarking database queries for task filtering. Ensure indices exist on user_id, status, and priority columns.',
      priority: 'high',
      status: 'completed',
      category: 'Database',
      due_date: '2026-07-29',
      subtasks: JSON.stringify([
        { id: 1, text: 'Enable SQLite PRAGMA journal_mode = WAL', completed: true },
        { id: 2, text: 'Add composite index on (user_id, status)', completed: true },
        { id: 3, text: 'Measure query latency under 1000 items', completed: true }
      ])
    },
    {
      title: '🎨 Redesign Kanban Card Glassmorphism Elevation',
      description: 'Enhance visual card hierarchy with glowing borders on hover, priority badge colors, and smooth drag animations.',
      priority: 'high',
      status: 'review',
      category: 'UI/UX Design',
      due_date: '2026-08-02',
      subtasks: JSON.stringify([
        { id: 1, text: 'Craft custom HSL CSS color variables for dark/light themes', completed: true },
        { id: 2, text: 'Add backdrop-filter blur and subtle box-shadow', completed: true },
        { id: 3, text: 'Test card hover states on 4K & Mobile viewports', completed: true }
      ])
    },

    // --- IN PROGRESS & REVIEW ---
    {
      title: '📊 Build Dynamic Subtask Progress Indicator',
      description: 'Calculate subtask completion percentage dynamically and display progress bar on Kanban & List cards.',
      priority: 'high',
      status: 'in_progress',
      category: 'Feature',
      due_date: '2026-08-03',
      subtasks: JSON.stringify([
        { id: 1, text: 'Compute completed/total ratio in Kanban card', completed: true },
        { id: 2, text: 'Add smooth CSS width transition on bar', completed: true },
        { id: 3, text: 'Support instant subtask toggle inside TaskModal', completed: false }
      ])
    },
    {
      title: '📱 Mobile Touch Drag-and-Drop Optimization',
      description: 'Ensure HTML5 drag events or fallback touch handlers function smoothly on iOS Safari and Android Chrome.',
      priority: 'medium',
      status: 'review',
      category: 'Mobile',
      due_date: '2026-08-04',
      subtasks: JSON.stringify([
        { id: 1, text: 'Add touchmove and touchend event handlers', completed: true },
        { id: 2, text: 'Increase touch target padding for action buttons', completed: true },
        { id: 3, text: 'Verify responsive bottom drawer modal on small screens', completed: true }
      ])
    },
    {
      title: '📈 Product Analytics & Metric Visualizations',
      description: 'Render productivity completion ring using SVG gradients, status breakdown cards, and real-time activity stream.',
      priority: 'medium',
      status: 'completed',
      category: 'Analytics',
      due_date: '2026-07-30',
      subtasks: JSON.stringify([
        { id: 1, text: 'Create GET /api/tasks/analytics endpoint', completed: true },
        { id: 2, text: 'Build animated SVG circular progress ring', completed: true },
        { id: 3, text: 'Connect live activity log database feed', completed: true }
      ])
    },

    // --- TO DO & PLANNED ---
    {
      title: '🔔 Add Email & Web Push Notifications for Due Tasks',
      description: 'Schedule automated background cron job to alert users 24 hours before a task due date expires.',
      priority: 'medium',
      status: 'todo',
      category: 'Notification',
      due_date: '2026-08-06',
      subtasks: JSON.stringify([
        { id: 1, text: 'Setup Nodemailer transporter module', completed: false },
        { id: 2, text: 'Create node-cron scheduled job for daily check', completed: false },
        { id: 3, text: 'Design responsive HTML email notification template', completed: false }
      ])
    },
    {
      title: '📂 Export Task Data to CSV & PDF Report',
      description: 'Allow users to download their task history, completion metrics, and category summaries in CSV/PDF format.',
      priority: 'low',
      status: 'todo',
      category: 'Reporting',
      due_date: '2026-08-10',
      subtasks: JSON.stringify([
        { id: 1, text: 'Add CSV generation function in backend', completed: false },
        { id: 2, text: 'Include Download PDF report button in Analytics tab', completed: false }
      ])
    },
    {
      title: '🏷️ Customizable Task Tags & Color Labels',
      description: 'Enable users to create custom tags (e.g. #Sprint1, #Frontend, #UrgentFix) with custom picker colors.',
      priority: 'low',
      status: 'todo',
      category: 'Feature',
      due_date: '2026-08-12',
      subtasks: JSON.stringify([
        { id: 1, text: 'Update database schema for tags table', completed: false },
        { id: 2, text: 'Add tag filter pills to top filter bar', completed: false }
      ])
    },
    {
      title: '🧹 Automatic Archiving of Completed Tasks',
      description: 'Optionally move completed tasks older than 30 days into an Archive view to keep active Kanban board clean.',
      priority: 'low',
      status: 'todo',
      category: 'Maintenance',
      due_date: '2026-08-15',
      subtasks: JSON.stringify([
        { id: 1, text: 'Create archived column in tasks table', completed: false },
        { id: 2, text: 'Add Restore/Archive bulk actions', completed: false }
      ])
    }
  ];

  const insertTask = db.prepare(`
    INSERT INTO tasks (user_id, title, description, priority, status, category, due_date, subtasks)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const t of sampleTasks) {
    insertTask.run(userId, t.title, t.description, t.priority, t.status, t.category, t.due_date, t.subtasks);
  }

  // Seed realistic activity logs
  const insertLog = db.prepare(`
    INSERT INTO activity_logs (user_id, username, action, task_title)
    VALUES (?, ?, ?, ?)
  `);

  insertLog.run(userId, 'DemoUser', 'created task', 'Fix Critical Socket.io Reconnection Bug');
  insertLog.run(userId, 'DemoUser', 'moved status to in progress', 'Fix Critical Socket.io Reconnection Bug');
  insertLog.run(userId, 'DemoUser', 'created task', 'Optimize SQLite Queries & WAL Journal Mode');
  insertLog.run(userId, 'DemoUser', 'completed task', 'Optimize SQLite Queries & WAL Journal Mode');
  insertLog.run(userId, 'DemoUser', 'moved status to review', 'Redesign Kanban Card Glassmorphism Elevation');
  insertLog.run(userId, 'DemoUser', 'completed task', 'Product Analytics & Metric Visualizations');

  console.log(`✅ Seeded ${sampleTasks.length} rich tasks across all status columns & priorities!`);
}

seed().catch(err => {
  console.error('Seed error:', err);
});
