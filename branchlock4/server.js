import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { exec } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// Ensure directories exist
const uploadsDir = path.join(__dirname, 'uploads');
const outputsDir = path.join(__dirname, 'outputs');
const tempDir = path.join(__dirname, 'temp');

if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);
if (!fs.existsSync(outputsDir)) fs.mkdirSync(outputsDir);
if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir);

// Multer setup for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.post('/upload', upload.single('jarFile'), (req, res) => {
  if (!req.file) {
    return res.status(400).send('No file uploaded.');
  }
  res.json({ message: 'File uploaded successfully', fileId: req.file.filename });
});

app.post('/obfuscate', (req, res) => {
  const { fileId, options } = req.body;
  const inputPath = path.join(uploadsDir, fileId);
  const outputPath = path.join(outputsDir, `obfuscated_${fileId}`);
  const configPath = path.join(tempDir, `config_${Date.now()}.json`);

  // Generate config
  const config = {
    input: inputPath,
    output: outputPath,
    libraries: options.libraries || [],
    demo: options.demo || false,
    android: options.android || false,
    debug_mode: options.debug_mode || false,
    tasks: {},
    general: {
      name_iterator: options.name_iterator || "alphanumeric",
      remove_empty_directories: options.remove_empty_directories !== false,
      no_watermark: options.no_watermark || false,
      no_compress: options.no_compress || false,
      target_version: options.target_version || 61,
      disable_class_limit: options.disable_class_limit || false,
      random_seed: options.random_seed || null,
      load_inner_jars: options.load_inner_jars !== false,
      include: options.include || [],
      exclude: options.exclude || []
    }
  };

  // Add tasks based on options
  const taskMapping = {
    'references': 'references',
    'string_encryption': 'strings',
    'flow_obfuscation': 'flow',
    'number_obfuscation': 'numbers',
    'signature_obfuscation': 'rename',
    'reflection_obfuscation': 'scramble',
    'crash_tools': 'crasher',
    'watermark': 'watermark',
    'demo_watermark': 'demo_watermark'
  };
  const taskOptions = Object.keys(taskMapping);
  taskOptions.forEach(task => {
    if (options.tasks && options.tasks[task]) {
      const backendId = taskMapping[task];
      config.tasks[backendId] = { enabled: true };
      if (task === 'references') {
        config.tasks[backendId].exclude = options.tasks[task].exclude || [];
        config.tasks[backendId].include = options.tasks[task].include || [];
      }
      // Handle specific options for string_encryption
      if (task === 'string_encryption') {
        config.tasks[backendId].min_length = options.tasks[task].min_length || 0;
      }
      // Handle specific options for number_obfuscation
      if (task === 'number_obfuscation') {
        config.tasks[backendId].min_value = options.tasks[task].min_value || 0;
      }
      // Handle specific options for flow_obfuscation
      if (task === 'flow_obfuscation') {
        config.tasks[backendId].coverage = options.tasks[task].coverage / 100.0 || 0.5;
      }
    }
  });

  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));

  // Run obfuscation
  const jarPath = path.join(__dirname, 'build', 'libs', 'branchlock4-4.1.7-all.jar');
  const command = `java -jar "${jarPath}" "${configPath}"`;

  exec(command, (error, stdout, stderr) => {
    if (error) {
      console.error(`Error: ${error.message}`);
      return res.status(500).json({ error: error.message, stderr, stdout });
    }
    if (stderr) {
      console.log(`Stderr: ${stderr}`);
    }
    console.log(`Stdout: ${stdout}`);

    // Check if output file exists
    if (fs.existsSync(outputPath)) {
      res.json({ success: true, outputFile: `obfuscated_${fileId}`, stdout, stderr });
    } else {
      res.status(500).json({ error: 'Obfuscation failed, output file not found', stdout, stderr });
    }
  });
});

app.get('/download/:filename', (req, res) => {
  const filePath = path.join(outputsDir, req.params.filename);
  if (fs.existsSync(filePath)) {
    res.download(filePath);
  } else {
    res.status(404).send('File not found');
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
