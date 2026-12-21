import numpy as np
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap


def custom_mineral_cmap():
    """Perceptually rich obsidian -> amethyst -> antique gold -> ivory palette."""
    colors = [
        "#06070a",  # Deep obsidian trough
        "#151829",  # Midnight slate
        "#38295c",  # Amethyst node
        "#8c5a3c",  # Warm copper / bronze
        "#e6c25b",  # Luminous gold crest
        "#fff7db",  # White-gold resonance peak
    ]
    return LinearSegmentedColormap.from_list("quantum_loom", colors, N=512)


def simulate_corral(
    atom_positions,
    k_fermi=2.15,
    grid_size=600,
    extent=11.0,
    scattering_strength=0.85,
):
    """
    Solves 2D surface electron standing waves on Cu(111) via multiple-wave
    cylindrical scattering (J0 Bessel approximation for s-wave scatterers).
    """
    x = np.linspace(-extent, extent, grid_size)
    y = np.linspace(-extent, extent, grid_size)
    X, Y = np.meshgrid(x, y)

    # Background sea of free 2D surface electrons on Cu(111)
    psi_total = np.ones_like(X, dtype=np.complex128)

    # Solve self-consistent wave amplitudes at each atom site (multiple scattering)
    N = len(atom_positions)
    M = np.eye(N, dtype=np.complex128)
    for i in range(N):
        for j in range(N):
            if i != j:
                r_ij = np.linalg.norm(atom_positions[i] - atom_positions[j])
                # Outgoing cylindrical wave ~ exp(i*k*r) / sqrt(r)
                M[i, j] = (
                    scattering_strength
                    * np.exp(1j * k_fermi * r_ij)
                    / np.sqrt(r_ij + 0.15)
                )

    # Solve linear system for exact scattered wave weights at each atom
    b = np.ones(N, dtype=np.complex128)
    weights = np.linalg.solve(M, b)

    # Sum cylindrical waves radiating from every atom across the 2D copper plane
    for idx, (ax, ay) in enumerate(atom_positions):
        R = np.sqrt((X - ax) ** 2 + (Y - ay) ** 2) + 0.12
        psi_total += (
            weights[idx]
            * scattering_strength
            * np.exp(1j * k_fermi * R)
            / np.sqrt(R)
        )

    # Local Density of States (LDOS) ~ |psi|^2 (what the STM tip actually measures)
    ldos = np.abs(psi_total) ** 2
    # Gentle compression so atom cores don't blow out the delicate inner ripples
    ldos = np.tanh(ldos / np.percentile(ldos, 92))
    return X, Y, ldos


def render_corral(X, Y, ldos, atoms, title, subtitle, filename, foci=None):
    plt.style.use("dark_background")
    fig, ax = plt.subplots(figsize=(9, 9), dpi=300)
    fig.patch.set_facecolor("#06070a")
    ax.set_facecolor("#06070a")

    cmap = custom_mineral_cmap()
    ax.imshow(
        ldos,
        extent=[X.min(), X.max(), Y.min(), Y.max()],
        origin="lower",
        cmap=cmap,
        interpolation="bilinear",
    )

    # Subtle golden markers for the physical fence atoms
    ax.scatter(
        atoms[:, 0],
        atoms[:, 1],
        s=38,
        facecolors="#fff7db",
        edgecolors="#e6c25b",
        linewidths=1.2,
        zorder=5,
        label="Pinned Atoms (Fe / Co)",
    )

    # Optional markers for elliptical foci (Quantum Mirage)
    if foci is not None:
        for label, (fx, fy) in foci:
            ax.scatter(
                [fx],
                [fy],
                s=110,
                facecolors="none",
                edgecolors="#7de2d1",
                linewidths=1.4,
                linestyle="--",
                zorder=6,
            )
            ax.text(
                fx,
                fy - 0.65,
                label,
                color="#7de2d1",
                fontsize=8.5,
                ha="center",
                va="top",
                fontfamily="monospace",
            )

    ax.set_title(
        title.upper(),
        color="#e6c25b",
        fontsize=13,
        fontweight="bold",
        pad=18,
        fontfamily="monospace",
    )
    plt.suptitle(
        subtitle,
        color="#8a90a2",
        fontsize=9,
        y=0.92,
        fontfamily="monospace",
    )

    ax.set_xticks([])
    ax.set_yticks([])
    for spine in ax.spines.values():
        spine.set_edgecolor("#e6c25b")
        spine.set_alpha(0.3)
        spine.set_linewidth(1.0)

    plt.tight_layout()
    plt.savefig(filename, dpi=300, facecolor="#06070a")
    print(f"Saved: {filename}")
    plt.close()


if __name__ == "__main__":
    # 1. Classic 48-Atom Circular Quantum Corral (IBM 1993 geometry)
    n_circle = 48
    radius = 7.1  # nanometers
    angles = np.linspace(0, 2 * np.pi, n_circle, endpoint=False)
    circle_atoms = np.column_stack([radius * np.cos(angles), radius * np.sin(angles)])

    X, Y, ldos_circle = simulate_corral(circle_atoms, k_fermi=2.15)
    render_corral(
        X,
        Y,
        ldos_circle,
        circle_atoms,
        title="Quantum Loom // 02A — Circular Quantum Corral",
        subtitle="48 Iron Atoms on Cu(111) • Standing Surface Electron Waves (|ψ|²)",
        filename="corral_circle.png",
    )

    # 2. Elliptical Quantum Mirage (IBM 2000 geometry)
    # Ellipse with semi-major axis a=8.2 nm, eccentricity e=0.55
    a = 8.2
    e = 0.55
    b = a * np.sqrt(1 - e**2)
    c = a * e  # Focal distance from center

    n_ellipse = 36
    t = np.linspace(0, 2 * np.pi, n_ellipse, endpoint=False)
    ellipse_walls = np.column_stack([a * np.cos(t), b * np.sin(t)])

    # Place ONE real cobalt atom at Focus 1 (-c, 0); leave Focus 2 (+c, 0) empty!
    real_atom = np.array([[-c, 0.0]])
    mirage_atoms = np.vstack([ellipse_walls, real_atom])

    X, Y, ldos_mirage = simulate_corral(mirage_atoms, k_fermi=2.18)
    render_corral(
        X,
        Y,
        ldos_mirage,
        mirage_atoms,
        title="Quantum Loom // 02B — Quantum Mirage",
        subtitle="Elliptical Cobalt Stadium on Cu(111) • Real Atom at F1 Projected to Empty F2",
        filename="corral_mirage.png",
        foci=[("F1 (REAL ATOM)", (-c, 0)), ("F2 (EMPTY MIRAGE)", (c, 0))],
    )
