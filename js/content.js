window.AFTERMATH_CONTENT = {
  "title": "AfterMath",
  "subtitle": "Predicting 3D World Motion from Human and Robot Actions",
  "authors": [
    {
      "name": "Suyu Ye",
      "mark": "*"
    },
    {
      "name": "Yash Jangir",
      "mark": "*"
    },
    {
      "name": "Tianmin Shu",
      "mark": ""
    },
    {
      "name": "Homanga Bharadhwaj",
      "mark": ""
    }
  ],
  "affiliation": "Johns Hopkins University",
  "equal_note": "* Equal contribution",
  "links": [
    {
      "label": "Paper",
      "href": null
    },
    {
      "label": "arXiv",
      "href": null
    },
    {
      "label": "Code",
      "href": null
    }
  ],
  "tldr": "AfterMath predicts 3D point motion from one image and a planned action.",
  "abstract": "Anticipating how the world will respond to our actions is a central aspect of physical intelligence. We study this problem through action-conditioned 3D point trajectory prediction: given an initial image, its 3D pointmap, and a sequence of intended human or robot motions, we predict how points in the scene will move. We present AfterMath, which repurposes a pretrained video diffusion backbone to forecast these trajectories in a single forward pass, without iterative denoising. We represent actions through the 3D surface geometry of human hands and robot arms, providing a common geometric input across embodiments. To predict the motion of objects over time, we jointly predict point displacement, velocity, and acceleration, with motion-aware supervision and consistency constraints among these predictions. We evaluate this formulation on human interaction videos and demonstrations from five robot embodiments. On out-of-distribution human and robot evaluations, AfterMath improves dynamics quality (DQS) by 29% and 32%, respectively, over state-of-the-art (SOTA) methods. It also reaches comparable dynamics quality with 4.6× fewer training epochs on the human benchmark. Finally, we translate human gestures performed without an object into predicted object trajectories that guide robot execution across five real-world manipulation tasks.",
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
      "body": "Four human datasets and five robot datasets."
    },
    "numbers": {
      "heading": "Results",
      "body": "Two out-of-distribution benchmarks: OOD Human (50 phone-recorded videos) and OOD Robot (50 I2RT YAM clips).",
      "highlights": [
        {
          "value": "29%",
          "label": "higher DQS than state-of-the-art methods, OOD Human"
        },
        {
          "value": "32%",
          "label": "higher DQS than state-of-the-art methods, OOD Robot"
        },
        {
          "value": "4.6×",
          "label": "fewer training epochs for comparable DQS, OOD Human"
        },
        {
          "value": "5",
          "label": "real-world robot tasks driven by human gestures"
        }
      ],
      "table": {
        "caption": "OOD Human, 50 videos",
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
            "Ours (MSE)",
            "0.0880",
            "0.2084",
            "0.139",
            "0.113",
            "0.560",
            "0.235",
            "0.257"
          ],
          [
            "Ours (D/V/A)",
            "0.0804",
            "0.1770",
            "0.275",
            "0.247",
            "0.885",
            "0.471",
            "0.468"
          ]
        ],
        "bold": [
          [
            5,
            1
          ],
          [
            5,
            2
          ],
          [
            5,
            3
          ],
          [
            5,
            4
          ],
          [
            5,
            5
          ],
          [
            5,
            6
          ],
          [
            5,
            7
          ]
        ],
        "underline": [
          [
            1,
            1
          ],
          [
            1,
            2
          ],
          [
            1,
            3
          ],
          [
            1,
            4
          ],
          [
            1,
            5
          ],
          [
            1,
            7
          ],
          [
            3,
            6
          ]
        ],
        "rule_after": [
          3
        ],
        "id": "ood_human",
        "note": "Bold best, underlined second. ADE and FDE in teacher geometry units."
      },
      "tables": [
        {
          "caption": "OOD Human, 50 videos",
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
              "Ours (MSE)",
              "0.0880",
              "0.2084",
              "0.139",
              "0.113",
              "0.560",
              "0.235",
              "0.257"
            ],
            [
              "Ours (D/V/A)",
              "0.0804",
              "0.1770",
              "0.275",
              "0.247",
              "0.885",
              "0.471",
              "0.468"
            ]
          ],
          "bold": [
            [
              5,
              1
            ],
            [
              5,
              2
            ],
            [
              5,
              3
            ],
            [
              5,
              4
            ],
            [
              5,
              5
            ],
            [
              5,
              6
            ],
            [
              5,
              7
            ]
          ],
          "underline": [
            [
              1,
              1
            ],
            [
              1,
              2
            ],
            [
              1,
              3
            ],
            [
              1,
              4
            ],
            [
              1,
              5
            ],
            [
              1,
              7
            ],
            [
              3,
              6
            ]
          ],
          "rule_after": [
            3
          ],
          "id": "ood_human",
          "note": "Bold best, underlined second. ADE and FDE in teacher geometry units."
        },
        {
          "caption": "OOD Robot, 50 clips",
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
              "Ours (MSE)",
              "0.0806",
              "0.1764",
              "0.206",
              "0.167",
              "0.810",
              "0.370",
              "0.367"
            ],
            [
              "Ours (D/V/A)",
              "0.0759",
              "0.1720",
              "0.315",
              "0.247",
              "0.972",
              "0.515",
              "0.516"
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
              1,
              5
            ],
            [
              1,
              6
            ],
            [
              1,
              7
            ],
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
            ]
          ],
          "rule_after": [
            3,
            5
          ],
          "id": "ood_robot",
          "note": "Bold best, underlined second. ADE and FDE in teacher geometry units. Released: public checkpoints, zero-shot."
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
      "alt": "DQS and object ADE over training epochs for AfterMath, PointWorld and UniTAS on OOD Human."
    }
  },
  "bibtex": "@inproceedings{ye2026aftermath,\n  title     = {AfterMath: Predicting 3D World Motion from Human and Robot Actions},\n  author    = {Ye, Suyu and Jangir, Yash and Shu, Tianmin and Bharadhwaj, Homanga},\n  booktitle = {PLACEHOLDER: under review},\n  year      = {2026}\n}"
};
