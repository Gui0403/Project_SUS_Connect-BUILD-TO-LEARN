"""Regras de validação puras (sem FastAPI nem banco)."""
import re

def only_digits(value: str) -> str:
    return re.sub(r"\D", "", value)

def is_valid_cpf(cpf: str) -> bool:
    """Valida um CPF (aceita só dígitos): tamanho, repetição e dígitos verificadores."""
    digits = only_digits(cpf)
    if len(digits) != 11 or len(set(digits)) == 1:
        return False
    nums = [int(c) for c in digits]
    for n in (9, 10):
        total = sum(nums[i] * (n + 1 - i) for i in range(n))
        check = (total * 10) % 11
        check = 0 if check == 10 else check
        if nums[n] != check:
            return False
    return True