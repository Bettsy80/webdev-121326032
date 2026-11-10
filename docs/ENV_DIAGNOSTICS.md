# Environment diagnostics

Date: 2026-11-09

Working directory: `/workspaces/webdev-121326032`

Only the six diagnostic commands requested by the user were run during the
diagnostic step. No files were modified or software installed during that step.
This report records those results; the commands were not rerun when saving it.

## Commands and outputs

### `java -version`

Exit code: 127

```text
/bin/bash: line 1: java: command not found
```

### `mvn -version`

Exit code: 127

```text
/bin/bash: line 1: mvn: command not found
```

### `which java`

Exit code: 1. No output.

### `which mvn`

Exit code: 1. No output.

### `ls -la .mvn`

Exit code: 2

```text
ls: cannot access '.mvn': No such file or directory
```

### `env | grep -i proxy`

Exit code: 1. No output.

## Findings

- Java and Maven are unavailable on the current `PATH`. These results do not
  establish whether installations exist elsewhere on disk.
- The standard Maven Wrapper configuration directory, `.mvn`, is absent.
  These commands do not establish whether a standalone `mvnw` file exists.
- No environment variables matched `proxy`, ignoring case. This does not rule
  out network restrictions or proxy configuration outside the environment.

## Previous download failure

The earlier JDK download attempt reported:

```text
curl: (6) Could not resolve host: api.adoptium.net
```

DNS resolution failed in the restricted execution environment. The exact cause
was not established by these diagnostics. The Maven download was chained after
the JDK download with `&&` and did not run. An elevated retry was interrupted;
there is no confirmed successful download or installation from that retry.

## Recommended preparation in GitHub Codespaces

Review and approve a small change to `.devcontainer/devcontainer.json` using
the official Dev Container Java feature, configured for Java 21 and Maven
installation. Rebuild the Codespace to make the toolchain reproducible rather
than manually downloading and executing installation scripts.

After rebuilding, verify `java -version` and `mvn -version`, then generate the
official Maven Wrapper using Maven. Wrapper generation and dependency resolution
still require network access. This recommendation has not been implemented;
no installation scripts were downloaded or executed while saving this report.
