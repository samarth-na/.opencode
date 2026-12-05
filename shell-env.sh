# shell-env.sh — BASH_ENV for the OpenCode shell tool.
#
# Bash sources this file for every non-interactive invocation
# (bash -c and scripts). It does not run for interactive terminals,
# which load ~/.bashrc instead.
#
# Rules for this file:
# - Stay silent. No echo or other output on stdout or stderr.
# - Stay fast. OpenCode sources it on every shell command.
# - No secrets. This file is read often and must be safe to read.
# - No interactive setup: no prompt, aliases, completions, or
#   starship/zoxide/fzf initialisation.
# - No interactive guard. This file exists to run non-interactively.

export SHELL=/usr/bin/bash

export HOMEBREW_PREFIX=/home/linuxbrew/.linuxbrew
export GOPATH="$HOME/go"
export BUN_INSTALL="$HOME/.bun"
export PNPM_HOME="$HOME/.local/share/pnpm"

# Assign PATH outright. Do not append or prepend: assignment is
# idempotent, and nested bash processes do not stack duplicates.
export PATH="/home/linuxbrew/.linuxbrew/bin:$HOME/.local/bin:$HOME/.opencode/bin:$HOME/.bun/bin:$HOME/.cargo/bin:$HOME/.local/share/pnpm:$HOME/go/bin:$HOME/.vite-plus/bin:$HOME/.turso:$HOME/.lmstudio/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
