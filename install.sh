#!/usr/bin/env bash
# Danube CLI installer
# Usage: curl -fsSL https://danubeai.com/install | bash
set -euo pipefail

BOLD="\033[1m"
GREEN="\033[32m"
RED="\033[31m"
DIM="\033[2m"
RESET="\033[0m"

REPO="https://github.com/danubeai/danube-cli.git"
INSTALL_DIR="${HOME}/.danube/cli"

info() { echo -e "${BOLD}$1${RESET}"; }
success() { echo -e "${GREEN}✓${RESET} $1"; }
error() { echo -e "${RED}✗${RESET} $1" >&2; }

command_exists() { command -v "$1" &>/dev/null; }

info "Installing Danube CLI..."

# Check if already installed — upgrade if so
if command_exists danube; then
  CURRENT_VERSION=$(danube --version 2>/dev/null || echo "unknown")
  info "danube-cli ${CURRENT_VERSION} found — upgrading..."
fi

# Ensure bun is installed
if ! command_exists bun; then
  info "Installing Bun runtime..."
  if curl -fsSL https://bun.sh/install | bash; then
    export BUN_INSTALL="${HOME}/.bun"
    export PATH="${BUN_INSTALL}/bin:${PATH}"
    success "Bun installed"
  else
    error "Failed to install Bun."
    echo ""
    echo "Please install Bun manually: https://bun.sh"
    exit 1
  fi
fi

# Ensure git is available
if ! command_exists git; then
  error "git is required but not installed."
  exit 1
fi

# Clone or update the CLI
if [ -d "${INSTALL_DIR}" ]; then
  info "Updating existing installation..."
  cd "${INSTALL_DIR}"
  git pull --ff-only
else
  info "Downloading Danube CLI..."
  git clone --depth 1 "${REPO}" "${INSTALL_DIR}"
  cd "${INSTALL_DIR}"
fi

# Install dependencies
info "Installing dependencies..."
bun install

# Link globally
info "Linking danube command..."
bun link

success "Danube CLI installed!"
echo ""
info "Get started:"
echo "  danube login"
echo "  danube search \"send email\""
echo ""
echo -e "${DIM}Installed to: ${INSTALL_DIR}${RESET}"
