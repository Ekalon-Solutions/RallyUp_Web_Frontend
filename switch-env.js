#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const configPath = path.join(__dirname, 'lib', 'config.ts');

const environments = {
  dev: 'development',
  prod: 'production',
  staging: 'staging'
};

const targetEnv = process.argv[2];

if (!targetEnv || !environments[targetEnv]) {
  console.error('Usage: node switch-env.js <dev|prod|staging>');
  process.exit(1);
}

try {
  let configContent = fs.readFileSync(configPath, 'utf8');
  
  // Update the CURRENT environment
  const newEnv = environments[targetEnv];
  const updated = configContent.replace(
    /CURRENT: '(development|production|staging)' as 'development' \| 'production' \| 'staging'/,
    `CURRENT: '${newEnv}' as 'development' | 'production' | 'staging'`
  );

  if (updated === configContent && !configContent.includes(`CURRENT: '${newEnv}'`)) {
    console.error('Error: CURRENT pattern not found in lib/config.ts; nothing changed. Use NEXT_PUBLIC_* env vars instead.');
    process.exit(1);
  }

  fs.writeFileSync(configPath, updated);
  
  console.log(`Switched to ${newEnv} environment`);
  
} catch (error) {
  console.error('Error switching environment:', error.message);
  process.exit(1);
}
