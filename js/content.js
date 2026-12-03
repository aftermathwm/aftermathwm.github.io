window.AFTERMATH_CONTENT = {
  "title": "AfterMath",
  "subtitle": "Predicting 3D World Motion from Human and Robot Actions",
  "authors": [
    {
      "name": "Suyu Ye",
      "href": "https://suyuye.com/",
      "mark": "*"
    },
    {
      "name": "Yash Jangir",
      "href": "https://offjangir.github.io/",
      "mark": "*"
    },
    {
      "name": "Tianmin Shu",
      "href": "https://www.tshu.io/",
      "mark": ""
    },
    {
      "name": "Homanga Bharadhwaj",
      "href": "https://homangab.github.io/",
      "mark": ""
    }
  ],
  "affiliation": "Johns Hopkins University",
  "equal_note": "* Equal contribution",
  "links": [
    {
      "label": "Paper",
      "href": "https://arxiv.org/abs/2612.04328"
    },
    {
      "label": "Code",
      "href": "https://github.com/aftermathwm/AfterMath"
    },
    {
      "label": "Model",
      "href": "https://huggingface.co/MichaelYe/aftermath"
    },
    {
      "label": "BibTeX",
      "href": "#citation"
    }
  ],
  "tldr": "Given a single RGB view and the planned motion of a human hand or robot arm, AfterMath predicts dense 3D trajectories for points throughout the scene.",
  "sections": {
    "task": {
      "heading": "The task",
      "body": "One frame and the future action in, 21 frames of 3D point tracks out."
    },
    "results": {
      "heading": "Predictions in 3D",
      "body": "Validation and OOD clips with observed hand or robot motion and predicted object motion."
    },
    "comparison": {
      "heading": "Comparison",
      "body": "AfterMath against PointWorld and UniTAS, with teacher-reconstructed reference tracks."
    },
    "counterfactual": {
      "heading": "Same scene, different action",
      "body": "The same first frame with two different hand trajectories."
    },
    "downstream": {
      "heading": "From gesture to robot",
      "body": "A gesture without the object becomes predicted tracks that a robot executes."
    },
    "method": {
      "heading": "Method",
      "body": "A pretrained video backbone predicts 3D point tracks in one forward pass.",
      "steps": [
        {
          "title": "Encode the scene",
          "body": "Frozen encoders for the image and its pointmap."
        },
        {
          "title": "Actions as geometry",
          "body": "Hand and robot surfaces become action tokens."
        },
        {
          "title": "One forward pass",
          "body": "Scene, action and query tokens through the video backbone."
        },
        {
          "title": "Displacement, velocity, acceleration",
          "body": "Predicted jointly and kept consistent."
        }
      ]
    },
    "data": {
      "heading": "Data",
      "body": ""
    },
    "numbers": {
      "heading": "Results",
      "body": "Training on both human and robot actions raises DQS by 19% over human-only training on OOD Human.",
      "highlights": [
        {
          "value": "7/7",
          "label": "metrics improved over the human-only model on OOD Human"
        },
        {
          "value": "0.002",
          "label": "DQS gap on OOD Robot (joint 0.514, robot-only 0.516)"
        },
        {
          "value": "4.6×",
          "label": "fewer epochs for the human-only model to reach PointWorld’s peak DQS"
        },
        {
          "value": "5",
          "label": "real-world robot tasks driven by human gestures"
        }
      ],
      "table": {
        "caption": "OOD Human, 50 phone-recorded videos",
        "columns": [
          "Method",
          "Obj. ADE ↓",
          "Obj. FDE ↓",
          "TVO ↑",
          "VVO ↑",
          "MoveF1 ↑",
          "MoveIoU ↑",
          "DQS ↑"
        ],
        "rows": [
          [
            "Stationary",
            "0.0955",
            "0.2399",
            "0.008",
            "0.000",
            "0.012",
            "0.016",
            "0.002"
          ],
          [
            "PointWorld",
            "0.0838",
            "0.1983",
            "0.208",
            "0.136",
            "0.738",
            "0.334",
            "0.362"
          ],
          [
            "UniTAS",
            "0.0980",
            "0.2380",
            "0.051",
            "0.042",
            "0.556",
            "0.129",
            "0.152"
          ],
          [
            "Wan2.1-I2V + TE",
            "0.1187",
            "0.2448",
            "0.151",
            "0.071",
            "0.691",
            "0.345",
            "0.296"
          ],
          [
            "Doppel + TrackEverything",
            "0.1057",
            "0.2159",
            "0.154",
            "0.095",
            "0.607",
            "0.294",
            "0.283"
          ],
          [
            "AfterMath (MSE)",
            "0.0880",
            "0.2084",
            "0.139",
            "0.113",
            "0.560",
            "0.235",
            "0.257"
          ],
          [
            "AfterMath (Human-only)",
            "0.0804",
            "0.1770",
            "0.275",
            "0.247",
            "0.885",
            "0.471",
            "0.468"
          ],
          [
            "AfterMath (Joint)",
            "0.0765",
            "0.1674",
            "0.364",
            "0.306",
            "0.921",
            "0.563",
            "0.555"
          ]
        ],
        "bold": [
          [
            7,
            1
          ],
          [
            7,
            2
          ],
          [
            7,
            3
          ],
          [
            7,
            4
          ],
          [
            7,
            5
          ],
          [
            7,
            6
          ],
          [
            7,
            7
          ]
        ],
        "underline": [
          [
            6,
            1
          ],
          [
            6,
            2
          ],
          [
            6,
            3
          ],
          [
            6,
            4
          ],
          [
            6,
            5
          ],
          [
            6,
            6
          ],
          [
            6,
            7
          ]
        ],
        "rule_after": [
          4
        ],
        "id": "ood_human",
        "note": "Bold best, underlined second. ADE and FDE in teacher geometry units."
      },
      "tables": [
        {
          "caption": "OOD Human, 50 phone-recorded videos",
          "columns": [
            "Method",
            "Obj. ADE ↓",
            "Obj. FDE ↓",
            "TVO ↑",
            "VVO ↑",
            "MoveF1 ↑",
            "MoveIoU ↑",
            "DQS ↑"
          ],
          "rows": [
            [
              "Stationary",
              "0.0955",
              "0.2399",
              "0.008",
              "0.000",
              "0.012",
              "0.016",
              "0.002"
            ],
            [
              "PointWorld",
              "0.0838",
              "0.1983",
              "0.208",
              "0.136",
              "0.738",
              "0.334",
              "0.362"
            ],
            [
              "UniTAS",
              "0.0980",
              "0.2380",
              "0.051",
              "0.042",
              "0.556",
              "0.129",
              "0.152"
            ],
            [
              "Wan2.1-I2V + TE",
              "0.1187",
              "0.2448",
              "0.151",
              "0.071",
              "0.691",
              "0.345",
              "0.296"
            ],
            [
              "Doppel + TrackEverything",
              "0.1057",
              "0.2159",
              "0.154",
              "0.095",
              "0.607",
              "0.294",
              "0.283"
            ],
            [
              "AfterMath (MSE)",
              "0.0880",
              "0.2084",
              "0.139",
              "0.113",
              "0.560",
              "0.235",
              "0.257"
            ],
            [
              "AfterMath (Human-only)",
              "0.0804",
              "0.1770",
              "0.275",
              "0.247",
              "0.885",
              "0.471",
              "0.468"
            ],
            [
              "AfterMath (Joint)",
              "0.0765",
              "0.1674",
              "0.364",
              "0.306",
              "0.921",
              "0.563",
              "0.555"
            ]
          ],
          "bold": [
            [
              7,
              1
            ],
            [
              7,
              2
            ],
            [
              7,
              3
            ],
            [
              7,
              4
            ],
            [
              7,
              5
            ],
            [
              7,
              6
            ],
            [
              7,
              7
            ]
          ],
          "underline": [
            [
              6,
              1
            ],
            [
              6,
              2
            ],
            [
              6,
              3
            ],
            [
              6,
              4
            ],
            [
              6,
              5
            ],
            [
              6,
              6
            ],
            [
              6,
              7
            ]
          ],
          "rule_after": [
            4
          ],
          "id": "ood_human",
          "note": "Bold best, underlined second. ADE and FDE in teacher geometry units."
        },
        {
          "caption": "OOD Robot, 50 I2RT YAM clips",
          "columns": [
            "Method",
            "Obj. ADE ↓",
            "Obj. FDE ↓",
            "TVO ↑",
            "VVO ↑",
            "MoveF1 ↑",
            "MoveIoU ↑",
            "DQS ↑"
          ],
          "rows": [
            [
              "Stationary",
              "0.0900",
              "0.2068",
              "0.007",
              "0.002",
              "0.032",
              "0.016",
              "0.007"
            ],
            [
              "PointWorld",
              "0.0847",
              "0.1819",
              "0.195",
              "0.114",
              "0.935",
              "0.395",
              "0.392"
            ],
            [
              "UniTAS",
              "0.0852",
              "0.1941",
              "0.102",
              "0.059",
              "0.494",
              "0.202",
              "0.209"
            ],
            [
              "Wan2.1-I2V + TE",
              "0.1800",
              "0.2842",
              "0.121",
              "0.050",
              "0.773",
              "0.367",
              "0.259"
            ],
            [
              "Doppel + TrackEverything",
              "0.0851",
              "0.1792",
              "0.273",
              "0.220",
              "0.826",
              "0.426",
              "0.444"
            ],
            [
              "PointWorld-L (released)",
              "0.0859",
              "0.1962",
              "0.123",
              "0.101",
              "0.722",
              "0.249",
              "0.282"
            ],
            [
              "UniTAS (released)",
              "0.0850",
              "0.1988",
              "0.051",
              "0.031",
              "0.203",
              "0.088",
              "0.090"
            ],
            [
              "AfterMath (MSE)",
              "0.0806",
              "0.1764",
              "0.206",
              "0.167",
              "0.810",
              "0.370",
              "0.367"
            ],
            [
              "AfterMath (Robot-only)",
              "0.0759",
              "0.1720",
              "0.315",
              "0.247",
              "0.972",
              "0.515",
              "0.516"
            ],
            [
              "AfterMath (Joint)",
              "0.0828",
              "0.1806",
              "0.307",
              "0.259",
              "0.966",
              "0.533",
              "0.514"
            ]
          ],
          "bold": [
            [
              8,
              1
            ],
            [
              8,
              2
            ],
            [
              8,
              3
            ],
            [
              8,
              5
            ],
            [
              8,
              7
            ],
            [
              9,
              4
            ],
            [
              9,
              6
            ]
          ],
          "underline": [
            [
              7,
              1
            ],
            [
              7,
              2
            ],
            [
              8,
              4
            ],
            [
              8,
              6
            ],
            [
              9,
              3
            ],
            [
              9,
              5
            ],
            [
              9,
              7
            ]
          ],
          "rule_after": [
            4,
            6
          ],
          "id": "ood_robot",
          "note": "Bold best, underlined second. ADE and FDE in teacher geometry units."
        }
      ]
    },
    "limitations": {
      "heading": "Limitations",
      "items": [
        {
          "title": "Teacher supervision",
          "body": "Teacher biases and errors can carry into the predictions."
        },
        {
          "title": "Data pipeline errors",
          "body": "Errors in the curation pipeline can accumulate."
        },
        {
          "title": "Hand pose accuracy",
          "body": "Wrong action inputs lead to wrong object trajectories."
        },
        {
          "title": "Unseen embodiments",
          "body": "Zero-shot transfer to unseen embodiments is out of scope."
        }
      ]
    }
  },
  "figures": {
    "arch": {
      "src": "assets/figures/arch.png",
      "width": 2000,
      "height": 858,
      "caption": "AfterMath architecture.",
      "alt": "Architecture: image, pointmap and hand motion are encoded, passed once through a video backbone, and decoded into 3D tracks, velocity and acceleration."
    },
    "baseline_qualitative": {
      "src": "assets/figures/baseline_qualitative.jpg",
      "width": 2000,
      "height": 821,
      "caption": "UniTAS, PointWorld and AfterMath against teacher-reconstructed reference tracks.",
      "alt": "Predicted 3D tracks from UniTAS, PointWorld and AfterMath on a bowl pickup and a robot pot lift, with teacher-reconstructed reference tracks."
    },
    "counterfactual": {
      "src": "assets/figures/counterfactual.jpg",
      "width": 2000,
      "height": 1441,
      "caption": "Two hand trajectories from one first frame. No ground truth for the transplanted hand.",
      "alt": "A plush toy in four phases with two hand inputs and the tracks predicted for each."
    },
    "downstream": {
      "src": "assets/figures/downstream.jpg",
      "width": 2000,
      "height": 960,
      "caption": "Human gesture, predicted 3D tracks, robot execution.",
      "alt": "Five tasks, each with the human gesture, the predicted 3D tracks and the robot execution."
    },
    "dataset": {
      "src": "assets/figures/dataset.png",
      "width": 2000,
      "height": 1391,
      "caption": "54,372 clips: 18,080 human, 36,292 robot.",
      "alt": "Ring charts: 18,080 human clips over four datasets and 36,292 robot clips over five."
    },
    "scaling": {
      "src": "assets/figures/scaling.png",
      "width": 2000,
      "height": 1243,
      "caption": "OOD Human: DQS and object ADE over training epochs.",
      "alt": "DQS and object ADE over training epochs for the human-only AfterMath model, PointWorld and UniTAS on OOD Human."
    }
  },
  "bibtex": "@misc{ye2026aftermathpredicting3dworld,\n      title={AfterMath: Predicting 3D World Motion from Human and Robot Actions},\n      author={Suyu Ye and Yash Jangir and Tianmin Shu and Homanga Bharadhwaj},\n      year={2026},\n      eprint={2612.04328},\n      archivePrefix={arXiv},\n      primaryClass={cs.CV},\n      url={https://arxiv.org/abs/2612.04328},\n}"
};
