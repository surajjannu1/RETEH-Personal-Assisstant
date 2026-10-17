import ast
import math
import re
import operator
from typing import Any, Dict, Union

# Whitelisted operators for safe AST evaluation
SAFE_OPERATORS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.FloorDiv: operator.floordiv,
    ast.Mod: operator.mod,
    ast.Pow: operator.pow,
    ast.USub: operator.neg,
    ast.UAdd: operator.pos,
}

# Whitelisted math functions and constants
SAFE_FUNCTIONS = {
    "sqrt": math.sqrt,
    "cbrt": math.cbrt if hasattr(math, "cbrt") else (lambda x: x ** (1 / 3)),
    "sin": math.sin,
    "cos": math.cos,
    "tan": math.tan,
    "asin": math.asin,
    "acos": math.acos,
    "atan": math.atan,
    "log": math.log,
    "log2": math.log2,
    "log10": math.log10,
    "exp": math.exp,
    "abs": abs,
    "round": round,
    "floor": math.floor,
    "ceil": math.ceil,
    "factorial": math.factorial,
    "gcd": math.gcd,
    "lcm": math.lcm if hasattr(math, "lcm") else (lambda a, b: abs(a * b) // math.gcd(a, b)),
    "pow": math.pow,
    "comb": math.comb if hasattr(math, "comb") else None,
    "perm": math.perm if hasattr(math, "perm") else None,
    "sum": sum,
    "min": min,
    "max": max,
}

SAFE_CONSTANTS = {
    "pi": math.pi,
    "e": math.e,
    "tau": math.tau,
}


def _safe_eval_node(node: ast.AST) -> Union[int, float]:
    """Recursively evaluates an AST node using strictly whitelisted safe math operations."""
    if isinstance(node, ast.Constant):
        if isinstance(node.value, (int, float)):
            return node.value
        raise ValueError(f"Unsupported constant type: {type(node.value)}")

    elif isinstance(node, ast.BinOp):
        left = _safe_eval_node(node.left)
        right = _safe_eval_node(node.right)
        op_type = type(node.op)
        if op_type in SAFE_OPERATORS:
            # Prevent excessive exponentiation denial-of-service
            if op_type is ast.Pow and (right > 1000 or left > 100000):
                raise ValueError("Exponentiation values too large")
            return SAFE_OPERATORS[op_type](left, right)
        raise ValueError(f"Unsupported binary operator: {op_type.__name__}")

    elif isinstance(node, ast.UnaryOp):
        operand = _safe_eval_node(node.operand)
        op_type = type(node.op)
        if op_type in SAFE_OPERATORS:
            return SAFE_OPERATORS[op_type](operand)
        raise ValueError(f"Unsupported unary operator: {op_type.__name__}")

    elif isinstance(node, ast.Name):
        name_lower = node.id.lower()
        if name_lower in SAFE_CONSTANTS:
            return SAFE_CONSTANTS[name_lower]
        raise ValueError(f"Unsupported identifier/variable: '{node.id}'")

    elif isinstance(node, ast.Call):
        if not isinstance(node.func, ast.Name):
            raise ValueError("Only standard mathematical function calls are supported")
        func_name = node.func.id.lower()
        if func_name not in SAFE_FUNCTIONS or SAFE_FUNCTIONS[func_name] is None:
            raise ValueError(f"Unsupported function: '{func_name}'")
        args = [_safe_eval_node(arg) for arg in node.args]
        return SAFE_FUNCTIONS[func_name](*args)

    elif isinstance(node, ast.List):
        return [_safe_eval_node(elt) for elt in node.elts]

    elif isinstance(node, ast.Tuple):
        return tuple(_safe_eval_node(elt) for elt in node.elts)

    raise ValueError(f"Unsupported syntax expression node: {type(node).__name__}")


def evaluate_expression(expr: str) -> Dict[str, Any]:
    """
    Safely evaluate a mathematical expression.
    Handles standard notation, '^' for exponent, percentages like '20% of 150', and clean output formatting.
    """
    clean_expr = expr.strip()
    
    # 1. Normalize percentage expressions e.g. "15% of 850" or "15% * 850"
    pct_match = re.search(r'([\d\.,]+)\s*%\s*(?:of|\*)\s*([\d\.,]+)', clean_expr, re.IGNORECASE)
    if pct_match:
        pct_val = float(pct_match.group(1).replace(",", ""))
        base_val = float(pct_match.group(2).replace(",", ""))
        res = (pct_val / 100.0) * base_val
        return {
            "success": True,
            "expression": f"{pct_val}% of {base_val:g}",
            "result": res,
            "formatted": f"{res:,.4f}".rstrip("0").rstrip(".")
        }

    # Normalize standalone percentage (e.g. 50%)
    if clean_expr.endswith("%"):
        try:
            val = float(clean_expr[:-1].replace(",", "").strip())
            res = val / 100.0
            return {
                "success": True,
                "expression": clean_expr,
                "result": res,
                "formatted": f"{res:g}"
            }
        except Exception:
            pass

    # 2. Preprocess standard symbols
    normalized = clean_expr.replace("×", "*").replace("÷", "/").replace("^", "**")
    # Remove commas in numbers like 1,000 -> 1000
    normalized = re.sub(r'(\d),(\d)', r'\1\2', normalized)

    # 3. Parse AST safely
    try:
        parsed = ast.parse(normalized, mode="eval")
        result = _safe_eval_node(parsed.body)
        
        # Round floating precision anomalies (e.g. 0.1 + 0.2 -> 0.3)
        if isinstance(result, float):
            result = round(result, 10)
            if result.is_integer():
                result = int(result)

        formatted_str = f"{result:,}" if isinstance(result, int) else f"{result:,.6f}".rstrip("0").rstrip(".")

        return {
            "success": True,
            "expression": clean_expr,
            "result": result,
            "formatted": formatted_str
        }
    except Exception as e:
        return {
            "success": False,
            "expression": clean_expr,
            "error": str(e)
        }


class CalculatorTool:
    """Builtin high-precision mathematical calculation tool for RETEH agent ReAct loop"""

    @staticmethod
    def calculate(expression: str) -> Dict[str, Any]:
        """
        Safely calculate mathematical formulas, arithmetic, scientific functions, and percentages.
        
        Args:
            expression: The arithmetic or algebraic string (e.g., '145 * 24', 'sqrt(256) + 12', '18% of 2400')
        """
        res = evaluate_expression(expression)
        if res.get("success"):
            return {
                "status": "success",
                "expression": res["expression"],
                "result": res["result"],
                "formatted": res["formatted"],
                "message": f"Calculation result for '{res['expression']}' is {res['formatted']}"
            }
        return {
            "status": "error",
            "expression": expression,
            "error": res.get("error", "Failed to evaluate expression")
        }
