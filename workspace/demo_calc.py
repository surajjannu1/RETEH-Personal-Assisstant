def calculate_total(items):
    total = 0
    for item in items:
        total += item['price'] * (1 - item.get('discount', 0))
    return total
