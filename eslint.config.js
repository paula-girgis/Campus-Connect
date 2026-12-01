import globals from 'globals';

export default [
    { ignores: ['coverage/**', 'backups/**'] },
    {
        files: ['**/*.js', '**/*.mjs'],
        languageOptions: { globals: globals.node },
        rules: {
            'no-undef': 'error',
            'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
            'no-unreachable': 'error'
        }
    }
];
