# Security Policy

## Supported Versions

We release patches for security vulnerabilities. Currently supported versions:

| Version | Supported          |
| ------- | ------------------ |
| 0.1.x   | :white_check_mark: |

## Reporting a Vulnerability

We take the security of OpenCrab seriously. If you have discovered a security vulnerability, please report it to us.

### How to Report

**Please do not report security vulnerabilities through public GitHub issues.**

Instead, please report them via email to: security@opencrab.dev

You should receive a response within 48 hours. If for some reason you do not, please follow up via email to ensure we received your original message.

### What to Include

Please include the following information:

- Type of issue (e.g. buffer overflow, SQL injection, cross-site scripting, etc.)
- Full paths of source file(s) related to the manifestation of the issue
- The location of the affected source code (tag/branch/commit or direct URL)
- Any special configuration required to reproduce the issue
- Step-by-step instructions to reproduce the issue
- Proof-of-concept or exploit code (if possible)
- Impact of the issue, including how an attacker might exploit it

### Security Features

OpenCrab implements several security features:

- **Capability-based permission system**: Fine-grained access control for modules
- **WebAssembly sandboxing**: Isolated execution environment
- **Environment variable protection**: No hardcoded secrets
- **Input validation**: All user inputs are validated
- **Error handling**: Secure error messages without sensitive data leakage

## Security Best Practices

When using OpenCrab:

1. **Never commit API keys or secrets**
   - Use environment variables
   - Add sensitive files to `.gitignore`

2. **Review module permissions**
   - Only grant necessary permissions
   - Be cautious with high-risk permissions (ProcessExec, SystemModify)

3. **Keep dependencies up to date**
   - Regularly update Rust crates
   - Update npm packages
   - Monitor security advisories

4. **Monitor error logs**
   - Check for suspicious activity
   - Report unusual behavior

5. **Use secure communication**
   - HTTPS for API calls
   - Secure WebSocket connections

## Security Architecture

### Permission Levels

| Permission | Risk Level | Description |
|------------|------------|-------------|
| FsRead | Low | Read file system |
| FsWrite | Medium | Write to file system |
| ProcessExec | High | Execute external processes |
| SystemModify | Critical | Modify system settings |

### Sandboxing

All Wasm modules run in a sandboxed environment with:
- Limited memory access
- Restricted system calls
- Isolated execution context
- Permission-based resource access

### Data Protection

- **Local storage**: All data stored locally on user's machine
- **No telemetry**: No usage data sent to external servers
- **Encrypted storage**: Sensitive data encrypted at rest (optional)

## Vulnerability Response Process

1. **Report received**: Acknowledgment within 48 hours
2. **Triage**: Assessment of severity and impact
3. **Fix development**: Patch created and tested
4. **Release**: Security patch released
5. **Disclosure**: Public disclosure after fix is available

## Security Updates

Security updates will be released as patch versions (e.g., 0.1.1, 0.1.2) and announced via:

- GitHub Security Advisories
- Release notes
- Project documentation

## Contact

For security concerns, contact:
- Email: security@opencrab.dev
- PGP Key: [Available upon request]

---

Thank you for helping keep OpenCrab secure! 🔒
