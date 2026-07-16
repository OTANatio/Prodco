#!/usr/bin/env python3
import sys
import os
import json
import argparse
import math

def generate_lut_cube(lut_name, camera_profile, output_path):
    print(f"[*] Initializing Custom LUT Compiler for profile: {camera_profile}")
    print(f"[*] Mapping creative direction: {lut_name}")
    
    # 3D LUT Cube size (usually 17, 33, or 65)
    size = 33
    
    # Create output directory if it doesn't exist
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    
    # Generate standard .cube format content
    with open(output_path, 'w') as f:
        f.write(f'# GradeFlow AI Custom LUT\n')
        f.write(f'# Created for Creative Direction: {lut_name}\n')
        f.write(f'# Source Profile: {camera_profile}\n')
        f.write(f'TITLE "{lut_name}"\n')
        f.write(f'LUT_3D_SIZE {size}\n')
        
        # Write 3D RGB lattice values
        for r in range(size):
            for g in range(size):
                for b in range(size):
                    # Base normalized values
                    nr = r / (size - 1)
                    ng = g / (size - 1)
                    nb = b / (size - 1)
                    
                    # Apply custom transformations based on direction
                    if "Warm" in lut_name:
                        # Boost red highlights, add yellow midtones
                        nr = min(1.0, nr * 1.05 + 0.02)
                        ng = min(1.0, ng * 1.02 + 0.01)
                        nb = max(0.0, nb * 0.96)
                    elif "Moody" in lut_name or "Teal" in lut_name:
                        # Cool shadows, warm highlights (teal/orange)
                        if nr < 0.5:
                            nb = min(1.0, nb * 1.08)
                            ng = min(1.0, ng * 1.03)
                            nr = max(0.0, nr * 0.92)
                        else:
                            nr = min(1.0, nr * 1.06)
                            ng = min(1.0, ng * 1.01)
                            nb = max(0.0, nb * 0.94)
                    elif "Retro" in lut_name or "Vintage" in lut_name:
                        # Desaturate and lift blacks (flat curves)
                        gray = 0.2126 * nr + 0.7152 * ng + 0.0722 * nb
                        nr = nr * 0.8 + gray * 0.2
                        ng = ng * 0.8 + gray * 0.2
                        nb = nb * 0.8 + gray * 0.2
                        # Lift shadows
                        nr = nr * 0.9 + 0.05
                        ng = ng * 0.9 + 0.05
                        nb = nb * 0.9 + 0.05
                    
                    # Format with 6 decimal places
                    f.write(f"{nr:.6f} {ng:.6f} {nb:.6f}\n")
                    
    print(f"[+] Custom LUT compiled successfully: {output_path}")
    return {
        "status": "success",
        "lutName": lut_name,
        "cubePath": output_path,
        "cubeSize": size
    }

def main():
    parser = argparse.ArgumentParser(description="GradeFlow AI Custom LUT Compiler")
    parser.add_argument("--directionName", required=True, help="Creative direction name")
    parser.add_argument("--cameraProfile", required=True, help="Detected source profile")
    parser.add_argument("--outputPath", required=True, help="Path where .cube will be saved")
    
    args = parser.parse_args()
    
    try:
        res = generate_lut_cube(args.directionName, args.cameraProfile, args.outputPath)
        print("JSON_RESULT_START")
        print(json.dumps(res))
        print("JSON_RESULT_END")
    except Exception as e:
        print(f"[-] Error compiling LUT: {str(e)}", file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()
