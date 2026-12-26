"""
Réseau d'exercice à la manière de NetPractice, conçu pour la fiche (aucun niveau recopié),
et programme qui le vérifie : sous-réseaux sans chevauchement, calcul binaire d'une adresse,
trajets entre toutes les machines. netpractice.py en tire le schéma.

Lancer depuis ce dossier : python3 netpractice_check.py
"""
import sys
from ipaddress import ip_address, ip_interface, ip_network

# Une entrée par appareil : adresse de chaque interface, nommée par son sous-réseau, et
# routes (destination, passerelle). Les blocs publics viennent de la RFC 5737 (exemples).
DEVICES = {
    'Internet': {
        'interfaces': {'wan': '198.51.100.1/30'},
        'routes': [('203.0.113.0/24', '198.51.100.2')],
    },
    'R2': {
        'interfaces': {
            'wan': '198.51.100.2/30',
            'link': '203.0.113.253/30',
            'srv': '203.0.113.142/28',
        },
        'routes': [
            ('203.0.113.0/25', '203.0.113.254'),
            ('0.0.0.0/0', '198.51.100.1'),
        ],
    },
    'R1': {
        'interfaces': {
            'link': '203.0.113.254/30',
            'lan': '203.0.113.62/26',
            'desk': '203.0.113.94/27',
        },
        'routes': [('0.0.0.0/0', '203.0.113.253')],
    },
    'A': {
        'interfaces': {'lan': '203.0.113.10/26'},
        'routes': [('0.0.0.0/0', '203.0.113.62')],
    },
    'B': {
        'interfaces': {'lan': '203.0.113.42/26'},
        'routes': [('0.0.0.0/0', '203.0.113.62')],
    },
    'C': {
        'interfaces': {'desk': '203.0.113.66/27'},
        'routes': [('0.0.0.0/0', '203.0.113.94')],
    },
    'D': {
        'interfaces': {'srv': '203.0.113.130/28'},
        'routes': [('0.0.0.0/0', '203.0.113.142')],
    },
}
ENDPOINTS = ('A', 'B', 'C', 'D', 'Internet')


class NetworkError(Exception):
    """Réseau mal configuré : le message nomme l'appareil ou le sous-réseau fautif."""


def subnets(devices):
    """
    Sous-réseau de chaque segment, contrôlé.

    Args:
        devices: dict au format de DEVICES.

    Returns:
        dict segment -> IPv4Network.

    Raises:
        NetworkError: masques différents sur un segment, adresse de réseau ou de diffusion
            donnée à une interface, adresse en double, sous-réseaux qui se chevauchent.
    """
    found, used = {}, {}
    for name, device in devices.items():
        for segment, text in device['interfaces'].items():
            interface = ip_interface(text)
            network = found.setdefault(segment, interface.network)
            if interface.network != network:
                raise NetworkError(f'{name}: {text} is outside {segment} ({network})')
            if interface.ip in (network.network_address, network.broadcast_address):
                raise NetworkError(f'{name}: {interface.ip} is reserved in {network}')
            if interface.ip in used:
                owner = used[interface.ip]
                raise NetworkError(f'{name}: {interface.ip} already used by {owner}')
            used[interface.ip] = name
    seen = []
    for segment, network in found.items():
        for other, block in seen:
            if network.overlaps(block):
                raise NetworkError(f'{segment} ({network}) overlaps {other} ({block})')
        seen.append((segment, network))
    return found


def neighbor(devices, device, address):
    """
    Appareil qui porte une adresse sur un segment directement relié.

    Args:
        devices: dict au format de DEVICES.
        device: nom de l'appareil émetteur.
        address: IPv4Address visée.

    Returns:
        Nom de l'appareil, ou None si aucun segment relié ne porte cette adresse.
    """
    mine = devices[device]['interfaces']
    for segment, text in mine.items():
        if address not in ip_interface(text).network:
            continue
        for name, other in devices.items():
            peer = other['interfaces'].get(segment)
            if peer and ip_interface(peer).ip == address:
                return name
    return None


def trace(devices, source, target):
    """
    Trajet d'un paquet d'une machine à une autre, par la route au plus long préfixe.

    Args:
        devices: dict au format de DEVICES.
        source: nom de la machine émettrice.
        target: nom de la machine visée.

    Returns:
        Liste des routeurs traversés, vide si les deux machines se joignent directement.

    Raises:
        NetworkError: pas de route, passerelle injoignable ou boucle.
    """
    address = ip_interface(next(iter(devices[target]['interfaces'].values()))).ip
    node, path = source, []
    while True:
        if neighbor(devices, node, address) == target:
            return path
        routes = [
            (ip_network(block), ip_address(gateway))
            for block, gateway in devices[node]['routes']
            if address in ip_network(block)
        ]
        if not routes:
            raise NetworkError(f'{source} -> {target}: no route on {node}')
        gateway = max(routes, key=lambda route: route[0].prefixlen)[1]
        following = neighbor(devices, node, gateway)
        if following is None:
            raise NetworkError(f'{source} -> {target}: {node} cannot reach {gateway}')
        if following in path or following == source:
            raise NetworkError(f'{source} -> {target}: loop through {following}')
        node = following
        path.append(node)


def bits(address, prefix):
    """Adresse en binaire pointé, avec une barre à la limite du préfixe."""
    text = '.'.join(f'{byte:08b}' for byte in address.packed)
    cut = prefix + (prefix - 1) // 8
    return f'{text[:cut]}|{text[cut:]}'


def report(devices):
    """Lignes du bilan : sous-réseaux, calcul binaire de A, tableau des trajets."""
    found = subnets(devices)
    lines = ['SUBNET             FIRST HOST      LAST HOST       BROADCAST']
    for network in sorted(found.values()):
        first, last = network.network_address + 1, network.broadcast_address - 1
        lines.append(
            f'{str(network):<19}{str(first):<16}{str(last):<16}{network.broadcast_address}'
        )
    interface = ip_interface(devices['A']['interfaces']['lan'])
    prefix = interface.network.prefixlen
    lines += [
        f'{len(found)} subnets, no overlap',
        '',
        f'A   address  {bits(interface.ip, prefix)}   {interface.ip}',
        f'    mask     {bits(interface.netmask, prefix)}   {interface.netmask}',
        f'    network  {bits(interface.network.network_address, prefix)}'
        f'   {interface.network}',
        '',
        'ROUTERS CROSSED (row: from, column: to)',
        (' ' * 10 + ''.join(f'{name:<10}' for name in ENDPOINTS)).rstrip(),
    ]
    for source in ENDPOINTS:
        cells = []
        for target in ENDPOINTS:
            if source == target:
                cells.append('.')
            else:
                cells.append(' '.join(trace(devices, source, target)) or 'direct')
        lines.append(f'{source:<10}' + ''.join(f'{cell:<10}' for cell in cells).rstrip())
    total = len(ENDPOINTS) * (len(ENDPOINTS) - 1)
    lines.append(f'{total}/{total} paths reach their target')
    return lines


def main():
    """Affiche le bilan ; code 1 et cause nommée si le réseau est mal configuré."""
    try:
        print('\n'.join(report(DEVICES)))
    except NetworkError as error:
        sys.exit(f'error: {error}')


if __name__ == '__main__':
    main()
